import {
  AnswerRequestSchema,
  DriverAccountSchema,
  DriverEarningsSchema,
  DriverHomeSchema,
  DriverTripDetailsSchema,
  DriverTripSchema,
  FinishTripSchema,
  IdSchema,
  SaveLicenceSchema,
  SetOnlineSchema,
  StartTripSchema,
  type Booking,
  type Driver,
  type DriverAccount,
  type DriverEarning,
  type DriverTrip,
  type DriverTripDetails,
  type TripRequest,
} from "@car-rentals/contracts";
import { utcToLocal, type DriverGateway, type DriverTripGateway } from "@car-rentals/core";
import { z } from "zod";
import { once, requireUser, type Backend, type RequestContext } from "../backend";
import { documentsOf, saveDocument, submitForCheck } from "../checks";
import type { Database } from "../database";
import { findFinishedAt, toDriverShare, toPaidWeekly, toPayouts } from "../earnings";
import { fail } from "../errors";
import { DRIVER_DEADLINE_MS, acceptRequest, cancelByDriver, findBooking, findRequest, finishHourly, refuseRequest, saveBooking, setOffline, type TripWithDriver } from "../lifecycle";
import { ETA_MINUTES } from "../tracking";
import { moveBooking } from "../transitions";

const nothing = { schema: z.undefined(), value: undefined };
const Done = z.undefined();
const id = (value: string) => ({ schema: IdSchema, value });

function requireDriver(ctx: RequestContext): Driver {
  const user = requireUser(ctx);
  if (user.role !== "DRIVER") return fail("FORBIDDEN", "Only drivers can do this");
  return ctx.db.drivers.find((d) => d.id === user.driverId) ?? fail("NOT_FOUND", "This driver doesn't exist");
}

/** A trip of another driver looks the same as one that doesn't exist. */
function ownTrip(ctx: RequestContext, bookingId: string): TripWithDriver {
  const driver = requireDriver(ctx);
  const booking = findBooking(ctx.db, bookingId);
  return booking.mode !== "SELF_DRIVE" && booking.driverId === driver.id ? booking : fail("NOT_FOUND", `No trip ${bookingId}`);
}

const ownTrips = (db: Database, driver: Driver) =>
  db.bookings.filter((b): b is TripWithDriver => b.mode !== "SELF_DRIVE" && b.driverId === driver.id);

const OPEN: ReadonlySet<Booking["state"]> = new Set(["DRIVER_ASSIGNED", "DRIVER_ARRIVED", "IN_PROGRESS"]);
const startOf = (booking: Booking) => Date.parse(booking.range.start);
const startFrom = (booking: Booking) => new Date(startOf(booking) - DRIVER_DEADLINE_MS);

// The schema leaves out everything else, e.g. the start code, the price and the ID of the customer.
function toTrip(db: Database, booking: TripWithDriver): DriverTrip {
  const customer = db.users.find((u) => u.id === booking.customerId);
  const bill = booking.mode === "HOURLY" ? booking.finalBill : undefined;
  return DriverTripSchema.parse({
    ...booking,
    customerName: customer?.name.split(" ")[0] ?? "Customer",
    customerPhone: OPEN.has(booking.state) ? customer?.phone : undefined,
    vehicle: db.vehicles.find((v) => v.id === booking.vehicleId),
    startFrom: booking.mode === "HOURLY" ? startFrom(booking).toISOString() : undefined,
    used: bill && { minutes: bill.usedMinutes, km: bill.usedKm },
  });
}

const toDetails = (ctx: RequestContext, bookingId: string): DriverTripDetails => {
  const booking = ownTrip(ctx, bookingId);
  return { trip: toTrip(ctx.db, booking), earnPaise: toDriverShare(ctx.db, booking) };
};

function toRequest(db: Database, driver: Driver): TripRequest | undefined {
  const search = findRequest(db, driver.id);
  const booking = search && findBooking(db, search.bookingId);
  const vehicle = db.vehicles.find((v) => v.id === search?.request?.vehicleId);
  if (!search || booking?.mode !== "CAB" || !vehicle) return undefined;
  const { pickup, drop, distanceKm, vehicleType } = booking;
  return {
    bookingId: booking.id,
    pickup,
    drop,
    distanceKm,
    etaMinutes: ETA_MINUTES[vehicleType],
    vehicle,
    earnPaise: toDriverShare(db, booking) ?? 0,
    expiresAt: search.endsAt,
  };
}

/** Finished trips, newest first. */
function toEarnings(db: Database, driver: Driver): DriverEarning[] {
  return ownTrips(db, driver)
    .flatMap((booking): DriverEarning[] => {
      const earnedAt = findFinishedAt(booking);
      const amountPaise = toDriverShare(db, booking);
      const { vehicle } = toTrip(db, booking);
      return earnedAt && amountPaise !== undefined ? [{ bookingId: booking.id, mode: booking.mode, vehicle, amountPaise, earnedAt }] : [];
    })
    .sort((a, b) => Date.parse(b.earnedAt) - Date.parse(a.earnedAt));
}

export function createDriverGateway(backend: Backend): DriverGateway {
  const toAccount = (db: Database, driver: Driver): DriverAccount => ({
    driver,
    partnerName: db.partners.find((p) => p.id === driver.partnerId)?.name ?? "",
    documents: documentsOf(db, { type: "DRIVER", id: driver.id }),
  });
  return {
    getAccount: () => backend.request(nothing, DriverAccountSchema, (_, ctx) => toAccount(ctx.db, requireDriver(ctx))),
    setOnline: (input) =>
      backend.request({ schema: SetOnlineSchema, value: input }, DriverAccountSchema, ({ isOnline }, ctx) => {
        const { db, now } = ctx;
        const driver = requireDriver(ctx);
        if (isOnline && driver.state !== "APPROVED") fail("INVALID_STATE", "This driver isn't approved");
        if (isOnline && driver.blockedReason) fail("ACCOUNT_BLOCKED", "This driver is blocked");
        if (isOnline) driver.isOnline = true;
        else setOffline(db, driver.id, now);
        return toAccount(db, driver);
      }),
    saveLicence: (input) =>
      backend.request({ schema: SaveLicenceSchema, value: input }, DriverAccountSchema, ({ fileName }, ctx) => {
        const driver = requireDriver(ctx);
        saveDocument(ctx.db, { subject: { type: "DRIVER", id: driver.id }, kind: "DRIVING_LICENCE", fileName }, ctx.at);
        return toAccount(ctx.db, driver);
      }),
    submitForCheck: () => backend.request(nothing, Done, (_, ctx) => submitForCheck(ctx.db, { type: "DRIVER", id: requireDriver(ctx).id }, ctx.at)),
  };
}

export function createDriverTripGateway(backend: Backend): DriverTripGateway {
  return {
    getHome: () =>
      backend.request(nothing, DriverHomeSchema, (_, ctx) => {
        const { db, at } = ctx;
        const driver = requireDriver(ctx);
        const dayOf = (utc: string) => utcToLocal(utc).slice(0, 10);
        const today = toEarnings(db, driver).filter((e) => dayOf(e.earnedAt) === dayOf(at));
        return {
          driver,
          request: toRequest(db, driver),
          trips: ownTrips(db, driver)
            .filter((b) => OPEN.has(b.state))
            .sort((a, b) => startOf(a) - startOf(b))
            .map((b) => toTrip(db, b)),
          today: { trips: today.length, earnPaise: today.reduce((sum, e) => sum + e.amountPaise, 0) },
        };
      }),
    answerRequest: (bookingId, input) =>
      backend.request({ schema: AnswerRequestSchema, value: input }, DriverTripSchema.nullable(), ({ accept }, ctx) => {
        const { db, now, at } = ctx;
        const driver = requireDriver(ctx);
        const booking = findBooking(db, bookingId);
        const isMine = booking.mode !== "SELF_DRIVE" && booking.driverId === driver.id;
        if (accept && isMine) return toTrip(db, booking);
        if (!accept && !isMine && db.refusals.some((r) => r.bookingId === bookingId && r.driverId === driver.id)) return null;
        if (findRequest(db, driver.id)?.bookingId !== bookingId) fail("REQUEST_CLOSED", "This request is closed");
        if (accept) acceptRequest(db, bookingId, driver.id, at);
        else refuseRequest(db, bookingId, driver.id, now);
        return accept ? toTrip(db, ownTrip(ctx, bookingId)) : null;
      }),
    listTrips: () =>
      backend.request(nothing, z.array(DriverTripSchema), (_, ctx) =>
        ownTrips(ctx.db, requireDriver(ctx))
          .sort((a, b) => startOf(b) - startOf(a))
          .map((b) => toTrip(ctx.db, b)),
      ),
    getTrip: (bookingId) => backend.request(id(bookingId), DriverTripDetailsSchema, (input, ctx) => toDetails(ctx, input)),
    arrive: (bookingId) =>
      backend.request(id(bookingId), DriverTripDetailsSchema, (input, ctx) => {
        const booking = ownTrip(ctx, input);
        if (booking.mode !== "CAB") fail("INVALID_STATE", "Only cab drivers say that they have arrived");
        if (booking.state !== "DRIVER_ARRIVED") saveBooking(ctx.db, moveBooking(booking, "DRIVER_ARRIVED", ctx.at));
        return toDetails(ctx, input);
      }),
    start: (bookingId, input) =>
      backend.request({ schema: StartTripSchema, value: input }, DriverTripDetailsSchema, ({ startCode }, ctx) => {
        const booking = ownTrip(ctx, bookingId);
        if (booking.state === "IN_PROGRESS") return toDetails(ctx, bookingId);
        if (booking.state !== (booking.mode === "CAB" ? "DRIVER_ARRIVED" : "DRIVER_ASSIGNED")) fail("INVALID_STATE", "This trip can't start now");
        if (booking.mode === "HOURLY" && ctx.now < startFrom(booking)) fail("INVALID_STATE", "It is too early to start this trip");
        if (booking.startCode !== startCode) fail("INVALID_CODE", "The start code is wrong");
        saveBooking(ctx.db, moveBooking(booking, "IN_PROGRESS", ctx.at));
        return toDetails(ctx, bookingId);
      }),
    finish: (bookingId, input) =>
      backend.request({ schema: FinishTripSchema, value: input }, DriverTripDetailsSchema, ({ usedKm }, ctx) => {
        const { db, at } = ctx;
        const booking = ownTrip(ctx, bookingId);
        if (booking.state === "COMPLETED") return toDetails(ctx, bookingId);
        if (booking.state !== "IN_PROGRESS") fail("INVALID_STATE", "This trip hasn't started");
        if (booking.mode === "CAB") saveBooking(db, moveBooking(booking, "COMPLETED", at));
        else finishHourly(db, booking, at, usedKm ?? fail("VALIDATION_FAILED", "The km are missing"));
        return toDetails(ctx, bookingId);
      }),
    cancel: (bookingId, key) =>
      backend.request(id(bookingId), Done, (input, ctx) => {
        const { db, now } = ctx;
        const driver = requireDriver(ctx);
        once(db, key, `driver-cancel:${input}:${driver.id}`, () => {
          ownTrip(ctx, input);
          cancelByDriver(db, input, now);
          return input;
        });
      }),
    getEarnings: () =>
      backend.request(nothing, DriverEarningsSchema, (_, ctx) => {
        const earnings = toEarnings(ctx.db, requireDriver(ctx));
        const payouts = toPayouts(earnings, ctx.now);
        return { shareBps: ctx.db.driverShareBps, earnings, payouts, ...toPaidWeekly(payouts, ctx.now) };
      }),
  };
}
