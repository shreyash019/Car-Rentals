import {
  BlockedTimeSchema,
  BlockTimeSchema,
  CheckSubjectSchema,
  DocumentRecordSchema,
  DriverInputSchema,
  EarningsSchema,
  IdSchema,
  PartnerAccountSchema,
  PartnerBookingDetailsSchema,
  PartnerBookingSchema,
  PartnerDriverSchema,
  PartnerVehicleSchema,
  SaveDocumentSchema,
  UpdateBusinessSchema,
  UpdateDriverSchema,
  VehicleAvailabilitySchema,
  VehicleInputSchema,
  type Booking,
  type CheckState,
  type CheckSubject,
  type Driver,
  type Earning,
  type Partner,
  type PartnerBooking,
  type Vehicle,
} from "@car-rentals/contracts";
import { utcToLocal, type PartnerDriverGateway, type PartnerGateway, type PartnerVehicleGateway, type PartnerWorkGateway } from "@car-rentals/core";
import { z } from "zod";
import { overlaps } from "../availability";
import { once, requireUser, type Backend, type RequestContext } from "../backend";
import { documentsOf, isEditable, saveDocument, submitForCheck } from "../checks";
import type { Database } from "../database";
import { findEarnedAt, toDriverPayees, toDriverShare, toEarningAmounts, toPaidWeekly, toPartnerMoney, toPayouts } from "../earnings";
import { fail } from "../errors";
import { findBooking, nextId } from "../lifecycle";
import { toBusyTimes } from "../self-drive";

const nothing = { schema: z.undefined(), value: undefined };
const Done = z.undefined();
const id = (value: string) => ({ schema: IdSchema, value });

function requirePartner(ctx: RequestContext): Partner {
  const user = requireUser(ctx);
  if (user.role !== "PARTNER") return fail("FORBIDDEN", "Only partners can do this");
  return ctx.db.partners.find((p) => p.id === user.partnerId) ?? fail("NOT_FOUND", "This partner doesn't exist");
}

// Something of another partner looks the same as something that doesn't exist.

const ownVehicle = (ctx: RequestContext, vehicleId: string): Vehicle => {
  const partner = requirePartner(ctx);
  return ctx.db.vehicles.find((v) => v.id === vehicleId && v.partnerId === partner.id) ?? fail("NOT_FOUND", `No vehicle ${vehicleId}`);
};

const ownDriver = (ctx: RequestContext, driverId: string): Driver => {
  const partner = requirePartner(ctx);
  return ctx.db.drivers.find((d) => d.id === driverId && d.partnerId === partner.id) ?? fail("NOT_FOUND", `No driver ${driverId}`);
};

function assertOwn(ctx: RequestContext, { type, id }: CheckSubject) {
  if (type === "VEHICLE") ownVehicle(ctx, id);
  else if (type === "DRIVER") ownDriver(ctx, id);
  else if (requirePartner(ctx).id !== id) fail("NOT_FOUND", `No partner ${id}`);
}

/** A draft or a rejected item can change completely. An approved one only where nobody has to check it again. */
function applyChanges<T extends { state: CheckState }>(item: T, changes: Partial<T>, freeAfterApproval: readonly (keyof T)[]) {
  const changed = (Object.keys(changes) as (keyof T)[]).filter((key) => changes[key] !== item[key]);
  const isAllowed = isEditable(item.state) || (item.state === "APPROVED" && changed.every((key) => freeAfterApproval.includes(key)));
  if (changed.length > 0 && !isAllowed) fail("INVALID_STATE", "This can't be changed now");
  Object.assign(item, changes);
}

export function createPartnerGateway(backend: Backend): PartnerGateway {
  const toAccount = (db: Database, partner: Partner) => ({ partner, documents: documentsOf(db, { type: "PARTNER", id: partner.id }) });
  return {
    getAccount: () => backend.request(nothing, PartnerAccountSchema, (_, ctx) => toAccount(ctx.db, requirePartner(ctx))),
    updateBusiness: (input) =>
      backend.request({ schema: UpdateBusinessSchema, value: input }, PartnerAccountSchema, (changes, ctx) => {
        const partner = requirePartner(ctx);
        applyChanges(partner, changes, ["contactName", "phone", "address"]);
        return toAccount(ctx.db, partner);
      }),
    saveDocument: (input) =>
      backend.request({ schema: SaveDocumentSchema, value: input }, DocumentRecordSchema, (document, ctx) => {
        assertOwn(ctx, document.subject);
        return saveDocument(ctx.db, document, ctx.at);
      }),
    submitForCheck: (subject) =>
      backend.request({ schema: CheckSubjectSchema, value: subject }, Done, (input, ctx) => {
        assertOwn(ctx, input);
        if (input.type === "PARTNER" && !requirePartner(ctx).name) fail("VALIDATION_FAILED", "The business details are missing");
        submitForCheck(ctx.db, input, ctx.at);
      }),
  };
}

export function createPartnerVehicleGateway(backend: Backend): PartnerVehicleGateway {
  const withDocuments = (db: Database, vehicle: Vehicle) => ({ vehicle, documents: documentsOf(db, { type: "VEHICLE", id: vehicle.id }) });

  function assertValid(db: Database, { plate, centreId }: Pick<Vehicle, "plate" | "centreId">, vehicleId?: string) {
    if (!db.centres.some((c) => c.id === centreId)) fail("NOT_FOUND", `No centre ${centreId}`);
    const plain = (value: string) => value.replaceAll(" ", "");
    if (db.vehicles.some((v) => v.id !== vehicleId && plain(v.plate) === plain(plate))) fail("PLATE_TAKEN", "This number plate is already used");
  }

  return {
    listVehicles: () =>
      backend.request(nothing, z.array(PartnerVehicleSchema), (_, ctx) => {
        const partner = requirePartner(ctx);
        return ctx.db.vehicles.filter((v) => v.partnerId === partner.id).reverse().map((v) => withDocuments(ctx.db, v));
      }),
    getVehicle: (vehicleId) => backend.request(id(vehicleId), PartnerVehicleSchema, (input, ctx) => withDocuments(ctx.db, ownVehicle(ctx, input))),
    createVehicle: (input, key) =>
      backend.request({ schema: VehicleInputSchema, value: input }, PartnerVehicleSchema, (details, ctx) => {
        const { db } = ctx;
        const partnerId = requirePartner(ctx).id;
        const vehicleId = once(db, key, `create-vehicle:${partnerId}`, () => {
          assertValid(db, details);
          const newId = nextId(db, "vehicle");
          db.vehicles.push({ ...details, id: newId, partnerId, rating: 0, imageUrls: [], state: "DRAFT" });
          return newId;
        });
        return withDocuments(db, ownVehicle(ctx, vehicleId));
      }),
    updateVehicle: (vehicleId, input) =>
      backend.request({ schema: VehicleInputSchema, value: input }, PartnerVehicleSchema, (details, ctx) => {
        const vehicle = ownVehicle(ctx, vehicleId);
        assertValid(ctx.db, details, vehicleId);
        applyChanges(vehicle, details, ["dailyRatePaise"]);
        return withDocuments(ctx.db, vehicle);
      }),
    getAvailability: (vehicleId) =>
      backend.request(id(vehicleId), VehicleAvailabilitySchema, (input, ctx) => {
        const vehicle = ownVehicle(ctx, input);
        const { db, now } = ctx;
        const blocked = db.blockedTimes
          .filter((b) => b.vehicleId === vehicle.id && Date.parse(b.range.end) > now.getTime())
          .sort((a, b) => Date.parse(a.range.start) - Date.parse(b.range.start));
        return { booked: toBusyTimes({ ...db, blockedTimes: [] }, vehicle.id, now), blocked };
      }),
    blockTime: (input) =>
      backend.request({ schema: BlockTimeSchema, value: input }, BlockedTimeSchema, ({ vehicleId, range }, ctx) => {
        const vehicle = ownVehicle(ctx, vehicleId);
        const { db, now, at } = ctx;
        const same = db.blockedTimes.find((b) => b.vehicleId === vehicleId && b.range.start === range.start && b.range.end === range.end);
        if (same) return same;
        if (![range.start, range.end].every((utc) => utcToLocal(utc).endsWith("T00:00"))) fail("VALIDATION_FAILED", "Only whole days can be blocked");
        if (utcToLocal(range.start).slice(0, 10) < utcToLocal(at).slice(0, 10)) fail("VALIDATION_FAILED", "These days are in the past");
        if (toBusyTimes(db, vehicle.id, now).some((busy) => overlaps(busy, range))) fail("DATES_UNAVAILABLE", "The car is booked or blocked on these days");
        const block = { id: nextId(db, "block"), vehicleId, range };
        db.blockedTimes.push(block);
        return block;
      }),
    unblockTime: (blockId) =>
      backend.request(id(blockId), Done, (input, ctx) => {
        const block = ctx.db.blockedTimes.find((b) => b.id === input);
        // Already removed: nothing to do, so the request can be repeated.
        if (!block) return void requirePartner(ctx);
        ownVehicle(ctx, block.vehicleId);
        ctx.db.blockedTimes = ctx.db.blockedTimes.filter((b) => b.id !== input);
      }),
  };
}

export function createPartnerDriverGateway(backend: Backend): PartnerDriverGateway {
  const withDocuments = (db: Database, driver: Driver) => ({ driver, documents: documentsOf(db, { type: "DRIVER", id: driver.id }) });
  return {
    listDrivers: () =>
      backend.request(nothing, z.array(PartnerDriverSchema), (_, ctx) => {
        const partner = requirePartner(ctx);
        return ctx.db.drivers.filter((d) => d.partnerId === partner.id).reverse().map((d) => withDocuments(ctx.db, d));
      }),
    getDriver: (driverId) => backend.request(id(driverId), PartnerDriverSchema, (input, ctx) => withDocuments(ctx.db, ownDriver(ctx, input))),
    createDriver: (input, key) =>
      backend.request({ schema: DriverInputSchema, value: input }, PartnerDriverSchema, (details, ctx) => {
        const { db } = ctx;
        const partnerId = requirePartner(ctx).id;
        const driverId = once(db, key, `create-driver:${partnerId}`, () => {
          if (db.users.some((u) => u.email.toLowerCase() === details.email.toLowerCase())) fail("ACCOUNT_EXISTS", "This email is already used");
          const newId = nextId(db, "driver");
          db.drivers.push({ ...details, id: newId, partnerId, rating: 0, isOnline: false, state: "DRAFT" });
          db.users.push({ ...details, id: nextId(db, "user"), role: "DRIVER", driverId: newId });
          return newId;
        });
        return withDocuments(db, ownDriver(ctx, driverId));
      }),
    updateDriver: (driverId, input) =>
      backend.request({ schema: UpdateDriverSchema, value: input }, PartnerDriverSchema, (changes, ctx) => {
        const driver = ownDriver(ctx, driverId);
        applyChanges(driver, changes, ["phone"]);
        ctx.db.users = ctx.db.users.map((u) => (u.role === "DRIVER" && u.driverId === driverId ? { ...u, ...changes } : u));
        return withDocuments(ctx.db, driver);
      }),
  };
}

const HIDDEN: ReadonlySet<Booking["state"]> = new Set(["PENDING_PAYMENT", "EXPIRED"]);

export function createPartnerWorkGateway(backend: Backend): PartnerWorkGateway {
  /** Bookings of the partner's cars. Unpaid ones may still disappear, so they are left out. */
  function ownBookings(ctx: RequestContext): { booking: Booking; vehicle: Vehicle }[] {
    const partner = requirePartner(ctx);
    return ctx.db.bookings.flatMap((booking) => {
      const vehicle = ctx.db.vehicles.find((v) => v.id === booking.vehicleId && v.partnerId === partner.id);
      return vehicle && !HIDDEN.has(booking.state) ? [{ booking, vehicle }] : [];
    });
  }

  // The schema leaves out everything else, e.g. the start code and the ID of the customer.
  const toPartnerBooking = (db: Database, { booking, vehicle }: { booking: Booking; vehicle: Vehicle }): PartnerBooking =>
    PartnerBookingSchema.parse({
      ...booking,
      customerName: db.users.find((u) => u.id === booking.customerId)?.name.split(" ")[0] ?? "Customer",
      vehicle,
      driver: booking.mode === "SELF_DRIVE" ? undefined : db.drivers.find((d) => d.id === booking.driverId),
    });

  return {
    listBookings: () =>
      backend.request(nothing, z.array(PartnerBookingSchema), (_, ctx) =>
        ownBookings(ctx)
          .sort((a, b) => Date.parse(b.booking.range.start) - Date.parse(a.booking.range.start))
          .map((item) => toPartnerBooking(ctx.db, item)),
      ),
    getBooking: (bookingId) =>
      backend.request(id(bookingId), PartnerBookingDetailsSchema, (input, ctx) => {
        const item = ownBookings(ctx).find(({ booking }) => booking.id === input) ?? fail("NOT_FOUND", `No booking ${input}`);
        const booking = findBooking(ctx.db, input);
        return {
          booking: toPartnerBooking(ctx.db, item),
          amounts: toEarningAmounts(ctx.db, booking),
          driverSharePaise: booking.mode !== "SELF_DRIVE" && booking.driverId ? toDriverShare(ctx.db, booking) : undefined,
          earnedAt: findEarnedAt(ctx.db, booking),
        };
      }),
    getEarnings: () =>
      backend.request(nothing, EarningsSchema, (_, ctx) => {
        const { db, now } = ctx;
        const partner = requirePartner(ctx);
        const bookings = ownBookings(ctx);
        const earnings = bookings
          .flatMap(({ booking, vehicle }): Earning[] => {
            const amounts = toEarningAmounts(db, booking);
            const earnedAt = findEarnedAt(db, booking);
            return amounts && earnedAt ? [{ ...amounts, bookingId: booking.id, mode: booking.mode, vehicle, earnedAt }] : [];
          })
          .sort((a, b) => Date.parse(b.earnedAt) - Date.parse(a.earnedAt));
        const payouts = toPayouts(earnings, now);
        const drivers = toDriverPayees(db, partner.id, now);
        return {
          feeBps: db.platformFeeBps,
          earnings,
          payouts,
          ...toPaidWeekly(payouts, now),
          ...toPartnerMoney(db, bookings.map(({ booking }) => booking)),
          drivers,
          owedToDriversPaise: drivers.reduce((sum, d) => sum + d.owedPaise, 0),
        };
      }),
  };
}
