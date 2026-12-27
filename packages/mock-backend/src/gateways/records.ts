import {
  BookingDetailsSchema,
  BookingListQuerySchema,
  BookingSchema,
  CentreSchema,
  IdSchema,
  PaymentRecordSchema,
  PaymentSchema,
  PlaceOptionSchema,
  TimeRangeSchema,
  RateTripSchema,
  TripLocationSchema,
  VehicleSchema,
  VehicleSearchSchema,
  type Booking,
  type BookingDetails,
  type Role,
} from "@car-rentals/contracts";
import type { BookingGateway, FleetGateway, PaymentGateway, PlaceGateway, TrackingGateway } from "@car-rentals/core";
import { z } from "zod";
import { isListed, isVehicleFree } from "../availability";
import { once, requireUser, type Backend } from "../backend";
import type { Database } from "../database";
import { fail } from "../errors";
import {
  cancelBooking,
  createPayment,
  findOpenPayment,
  findBooking,
  findDeposit,
  findPayment,
  saveBooking,
  savePayment,
  settlePayment,
} from "../lifecycle";
import { PLACE_OPTIONS } from "../places";
import { isOpenFor, toBusyTimes } from "../self-drive";
import { locateCar } from "../tracking";
import { moveBooking, movePayment } from "../transitions";
import { canSee, findVisible } from "./visible";

const nothing = { schema: z.undefined(), value: undefined };
const id = (value: string) => ({ schema: IdSchema, value });

/** Only the customer (and an admin) may see the start code. A driver has to ask for it. */
const withoutCode = (booking: Booking, role: Role): Booking =>
  booking.mode === "SELF_DRIVE" || role === "CUSTOMER" || role === "ADMIN" ? booking : { ...booking, startCode: undefined };

const toDetails = (db: Database, booking: Booking): BookingDetails => ({
  booking,
  driver: booking.mode === "SELF_DRIVE" ? undefined : db.drivers.find((d) => d.id === booking.driverId),
  vehicle: db.vehicles.find((v) => v.id === booking.vehicleId),
  rating: db.ratings.find((r) => r.bookingId === booking.id),
  payment: findPayment(db, booking),
  extraPayment: booking.mode === "HOURLY" ? db.payments.find((p) => p.id === booking.extraPaymentId) : undefined,
  deposit: findDeposit(db, booking),
  centre: booking.mode === "SELF_DRIVE" ? db.centres.find((c) => c.id === booking.centreId) : undefined,
});

export function createPlaceGateway(backend: Backend): PlaceGateway {
  return { listPlaces: () => backend.request(nothing, z.array(PlaceOptionSchema), () => [...PLACE_OPTIONS]) };
}

export function createFleetGateway(backend: Backend): FleetGateway {
  return {
    listCentres: () => backend.request(nothing, z.array(CentreSchema), (_, { db }) => db.centres),
    getCentre: (centreId) =>
      backend.request(id(centreId), CentreSchema, (input, { db }) =>
        db.centres.find((c) => c.id === input) ?? fail("NOT_FOUND", `No centre ${input}`),
      ),
    searchVehicles: (search) =>
      backend.request({ schema: VehicleSearchSchema, value: search }, z.array(VehicleSchema), ({ centreId, type, range }, { db }) =>
        db.vehicles.filter(
          (v) =>
            isListed(db, v) &&
            (!centreId || v.centreId === centreId) &&
            (!type || v.type === type) &&
            (!range || (isVehicleFree(db, v.id, range) && db.centres.some((c) => c.id === v.centreId && isOpenFor(c, range)))),
        ),
      ),
    getVehicle: (vehicleId) =>
      backend.request(id(vehicleId), VehicleSchema, (input, { db }) =>
        db.vehicles.find((v) => v.id === input && isListed(db, v)) ?? fail("NOT_FOUND", `No vehicle ${input}`),
      ),
    getBusyTimes: (vehicleId) =>
      backend.request(id(vehicleId), z.array(TimeRangeSchema), (input, { db, now }) => toBusyTimes(db, input, now)),
  };
}

export function createBookingGateway(backend: Backend): BookingGateway {
  return {
    listBookings: (query) =>
      backend.request({ schema: BookingListQuerySchema, value: query }, z.array(BookingSchema), ({ mode }, ctx) => {
        const user = requireUser(ctx);
        return ctx.db.bookings
          .filter((b) => canSee(ctx.db, user, b) && (!mode || b.mode === mode))
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
          .map((b) => withoutCode(b, user.role));
      }),
    getBooking: (bookingId) =>
      backend.request(id(bookingId), BookingDetailsSchema, (input, ctx) =>
        toDetails(ctx.db, withoutCode(findVisible(ctx, input), requireUser(ctx).role)),
      ),
    cancelBooking: (bookingId, key) =>
      backend.request(id(bookingId), BookingDetailsSchema, (input, ctx) => {
        const { db, at } = ctx;
        const booking = findVisible(ctx, input);
        const { role } = requireUser(ctx);
        if (role !== "CUSTOMER" && role !== "ADMIN") fail("FORBIDDEN", "Only the customer or an admin can cancel");
        once(db, key, `cancel:${input}`, () => cancelBooking(db, booking, at).id);
        return toDetails(db, findBooking(db, input));
      }),
    rateTrip: (bookingId, input, key) =>
      backend.request({ schema: RateTripSchema, value: input }, BookingDetailsSchema, (rating, ctx) => {
        const { db, at } = ctx;
        const booking = findVisible(ctx, bookingId);
        if (requireUser(ctx).role !== "CUSTOMER") fail("FORBIDDEN", "Only the customer can rate a trip");
        once(db, key, `rate:${bookingId}`, () => {
          const canRate = booking.state === "COMPLETED" && booking.mode !== "SELF_DRIVE" && !db.ratings.some((r) => r.bookingId === bookingId);
          if (!canRate) fail("INVALID_STATE", "This trip can't be rated");
          db.ratings.push({ ...rating, bookingId, createdAt: at });
          return bookingId;
        });
        return toDetails(db, booking);
      }),
  };
}

export function createTrackingGateway(backend: Backend): TrackingGateway {
  return {
    getLocation: (bookingId) =>
      backend.request(id(bookingId), TripLocationSchema.nullable(), (input, ctx) => locateCar(findVisible(ctx, input), ctx.now)),
  };
}

export function createPaymentGateway(backend: Backend): PaymentGateway {
  return {
    async pay(bookingId, key) {
      const result = await backend.request(
        id(bookingId),
        z.object({ payment: PaymentSchema.optional() }),
        (input, ctx) => {
          const { db, at } = ctx;
          const booking = findVisible(ctx, input);
          if (requireUser(ctx).role !== "CUSTOMER") fail("FORBIDDEN", "Only the customer can pay");

          // The car is lost before any money is taken. Returned instead of thrown, so the change is saved.
          if (db.settings.carTakenDuringCheckout && booking.state === "PENDING_PAYMENT" && !db.completedActions[key]) {
            saveBooking(db, moveBooking(booking, "EXPIRED", at));
            return {};
          }

          const paymentId = once(db, key, `pay:${input}`, () => {
            const open = findOpenPayment(db, booking);
            if (!open || (open.last && open.last.state !== "FAILED")) fail("INVALID_STATE", "This booking can't be paid now");
            const payment = createPayment(db, booking, at);
            if (db.settings.paymentResult === "FAILURE") savePayment(db, movePayment(payment, "FAILED", at));
            else if (db.settings.paymentResult === "UNCLEAR") db.unclearPaymentIds.push(payment.id);
            else settlePayment(db, payment, at);
            return payment.id;
          });
          return { payment: db.payments.find((p) => p.id === paymentId) };
        },
      );
      return result.payment ?? backend.request(nothing, PaymentSchema, () => fail("VEHICLE_UNAVAILABLE", "This car was just taken"));
    },
    getPayment: (paymentId) =>
      backend.request(id(paymentId), PaymentSchema, (input, ctx) => {
        const payment = ctx.db.payments.find((p) => p.id === input) ?? fail("NOT_FOUND", `No payment ${input}`);
        findVisible(ctx, payment.bookingId);
        return payment;
      }),
    listPayments: () =>
      backend.request(nothing, z.array(PaymentRecordSchema), (_, ctx) => {
        const user = requireUser(ctx);
        const { db } = ctx;
        return db.payments
          .flatMap((payment) => {
            const booking = findBooking(db, payment.bookingId);
            const { mode, range } = booking;
            return canSee(db, user, booking) ? [{ payment, mode, range, deposit: findDeposit(db, booking) }] : [];
          })
          .sort((a, b) => Date.parse(b.payment.createdAt) - Date.parse(a.payment.createdAt));
      }),
  };
}
