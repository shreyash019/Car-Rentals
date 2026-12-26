import {
  BookingDetailsSchema,
  BookingListQuerySchema,
  BookingSchema,
  CentreSchema,
  IdSchema,
  PaymentSchema,
  PlaceOptionSchema,
  VehicleSchema,
  VehicleSearchSchema,
  type Booking,
  type BookingDetails,
  type User,
} from "@car-rentals/contracts";
import type { BookingGateway, FleetGateway, PaymentGateway, PlaceGateway } from "@car-rentals/core";
import { z } from "zod";
import { isVehicleFree } from "../availability";
import { once, requireUser, type Backend, type RequestContext } from "../backend";
import type { Database } from "../database";
import { fail } from "../errors";
import {
  cancelBooking,
  createPayment,
  findBooking,
  findDeposit,
  findPayment,
  saveBooking,
  savePayment,
  settlePayment,
} from "../lifecycle";
import { PLACE_OPTIONS } from "../places";
import { moveBooking, movePayment } from "../transitions";

const nothing = { schema: z.undefined(), value: undefined };
const id = (value: string) => ({ schema: IdSchema, value });

function canSee(db: Database, user: User, booking: Booking): boolean {
  switch (user.role) {
    case "CUSTOMER":
      return booking.customerId === user.id;
    case "PARTNER":
      return db.vehicles.some((v) => v.id === booking.vehicleId && v.partnerId === user.partnerId);
    case "DRIVER":
      return booking.mode !== "SELF_DRIVE" && booking.driverId === user.driverId;
    case "CENTRE_STAFF":
      return booking.mode === "SELF_DRIVE" && booking.centreId === user.centreId;
    case "ADMIN":
      return true;
  }
}

/** A booking the user may not see looks the same as one that doesn't exist. */
function findVisible(ctx: RequestContext, bookingId: string): Booking {
  const user = requireUser(ctx);
  const { db } = ctx;
  const booking = findBooking(db, bookingId);
  return canSee(db, user, booking) ? booking : fail("NOT_FOUND", `No booking ${bookingId}`);
}

const toDetails = (db: Database, booking: Booking): BookingDetails => ({
  booking,
  payment: findPayment(db, booking),
  deposit: findDeposit(db, booking),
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
            v.state === "APPROVED" &&
            (!centreId || v.centreId === centreId) &&
            (!type || v.type === type) &&
            (!range || isVehicleFree(db.bookings, v.id, range)),
        ),
      ),
    getVehicle: (vehicleId) =>
      backend.request(id(vehicleId), VehicleSchema, (input, { db }) =>
        db.vehicles.find((v) => v.id === input && v.state === "APPROVED") ?? fail("NOT_FOUND", `No vehicle ${input}`),
      ),
  };
}

export function createBookingGateway(backend: Backend): BookingGateway {
  return {
    listBookings: (query) =>
      backend.request({ schema: BookingListQuerySchema, value: query }, z.array(BookingSchema), ({ mode }, ctx) => {
        const user = requireUser(ctx);
        return ctx.db.bookings
          .filter((b) => canSee(ctx.db, user, b) && (!mode || b.mode === mode))
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      }),
    getBooking: (bookingId) =>
      backend.request(id(bookingId), BookingDetailsSchema, (input, ctx) => toDetails(ctx.db, findVisible(ctx, input))),
    cancelBooking: (bookingId, key) =>
      backend.request(id(bookingId), BookingDetailsSchema, (input, ctx) => {
        const { db, at } = ctx;
        const booking = findVisible(ctx, input);
        const { role } = requireUser(ctx);
        if (role !== "CUSTOMER" && role !== "ADMIN") fail("FORBIDDEN", "Only the customer or an admin can cancel");
        once(db, key, `cancel:${input}`, () => cancelBooking(db, booking, at).id);
        return toDetails(db, findBooking(db, input));
      }),
  };
}

export function createPaymentGateway(backend: Backend): PaymentGateway {
  /** A cab is paid at the end; the other modes before the start. */
  const isPayable = (booking: Booking) =>
    booking.mode === "CAB" ? booking.state === "COMPLETED" : booking.state === "PENDING_PAYMENT";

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
            const last = findPayment(db, booking);
            if (!isPayable(booking) || (last && last.state !== "FAILED")) fail("INVALID_STATE", "This booking can't be paid now");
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
  };
}
