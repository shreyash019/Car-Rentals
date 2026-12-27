import {
  DepositSchema,
  DeskBookingDetailsSchema,
  DeskBookingSchema,
  HandOverSchema,
  IdSchema,
  InspectCarSchema,
  RefuseHandoverSchema,
  TakeBackSchema,
  type AuditAction,
  type CarRecord,
  type Customer,
  type SelfDriveBooking,
  type TakeBack,
} from "@car-rentals/contracts";
import type { CentreDeskGateway } from "@car-rentals/core";
import { z } from "zod";
import { requireStaff, writeAudit } from "../audit";
import { BUFFER_MS } from "../availability";
import { once, type Backend, type RequestContext } from "../backend";
import type { Database } from "../database";
import { fail } from "../errors";
import { findLicence } from "../licence";
import { cancelBooking, chargeDeposit, findDeposit, inspectCar, saveBooking } from "../lifecycle";
import { moveBooking } from "../transitions";

const nothing = { schema: z.undefined(), value: undefined };
const id = (value: string) => ({ schema: IdSchema, value });

/** Before the payment there is nothing for the centre to do. */
const NOT_PAID: ReadonlySet<SelfDriveBooking["state"]> = new Set(["PENDING_PAYMENT", "EXPIRED"]);
/** A cancelled or finished booking needs nobody at the centre. */
const CLOSED: ReadonlySet<SelfDriveBooking["state"]> = new Set([...NOT_PAID, "COMPLETED", "CANCELLED", "NO_SHOW"]);
const AWAY: ReadonlySet<SelfDriveBooking["state"]> = new Set(["PICKED_UP", "OVERDUE"]);
/** The customer had the car. */
const HAD_CAR: ReadonlySet<SelfDriveBooking["state"]> = new Set([...AWAY, "RETURNED", "INSPECTED", "COMPLETED"]);

/** Paid rentals of the centre where the user works. */
function ownBookings(ctx: RequestContext): SelfDriveBooking[] {
  const { centreId } = requireStaff(ctx);
  return ctx.db.bookings.filter((b): b is SelfDriveBooking => b.mode === "SELF_DRIVE" && b.centreId === centreId && !NOT_PAID.has(b.state));
}

/** A booking of another centre looks as if it didn't exist. */
const findOwn = (ctx: RequestContext, bookingId: string) => ownBookings(ctx).find((b) => b.id === bookingId) ?? fail("NOT_FOUND", `No booking ${bookingId}`);

const customerOf = (db: Database, { customerId }: SelfDriveBooking) =>
  db.users.find((u): u is Customer => u.role === "CUSTOMER" && u.id === customerId) ?? fail("INTERNAL_ERROR", "A booking without a customer");

const handoverMs = ({ range }: SelfDriveBooking) => Date.parse(range.start) - BUFFER_MS;
const isCarHere = (db: Database, { id: bookingId, vehicleId }: SelfDriveBooking) =>
  !db.bookings.some((b) => b.mode === "SELF_DRIVE" && b.vehicleId === vehicleId && b.id !== bookingId && AWAY.has(b.state));

const toDesk = (db: Database, booking: SelfDriveBooking) => ({
  booking,
  customer: customerOf(db, booking),
  vehicle: db.vehicles.find((v) => v.id === booking.vehicleId) ?? fail("INTERNAL_ERROR", "A booking without a car"),
  handoverFrom: new Date(handoverMs(booking)).toISOString(),
  isCarHere: isCarHere(db, booking),
});

export function createCentreDeskGateway(backend: Backend): CentreDeskGateway {
  const toDetails = (ctx: RequestContext, bookingId: string) => {
    const booking = findOwn(ctx, bookingId);
    const { db } = ctx;
    return {
      ...toDesk(db, booking),
      deposit: findDeposit(db, booking) ?? fail("INTERNAL_ERROR", "A rental without a deposit"),
      licence: findLicence(db, booking.customerId),
    };
  };
  const log = (ctx: RequestContext, action: AuditAction, booking: SelfDriveBooking, reason?: string) =>
    writeAudit(ctx, action, { type: "BOOKING", id: booking.id, name: customerOf(ctx.db, booking).name }, { reason });
  const toRecord = ({ km, fuelEighths, photos, note }: TakeBack, at: string): CarRecord => ({ at, km, fuelEighths, photos, ...(note && { note }) });

  return {
    listBookings: () =>
      backend.request(nothing, z.array(DeskBookingSchema), (_, ctx) =>
        ownBookings(ctx)
          .filter((b) => !CLOSED.has(b.state))
          .sort((a, b) => Date.parse(a.range.start) - Date.parse(b.range.start))
          .map((b) => toDesk(ctx.db, b)),
      ),
    getBooking: (bookingId) => backend.request(id(bookingId), DeskBookingDetailsSchema, (input, ctx) => toDetails(ctx, input)),

    markReady: (bookingId) =>
      backend.request(id(bookingId), DeskBookingDetailsSchema, (input, ctx) => {
        const { db, at } = ctx;
        const booking = findOwn(ctx, input);
        if (booking.state !== "READY_FOR_PICKUP") {
          if (!isCarHere(db, booking)) fail("INVALID_STATE", "Another customer still has the car");
          saveBooking(db, moveBooking(booking, "READY_FOR_PICKUP", at));
          log(ctx, "CAR_READY", booking);
        }
        return toDetails(ctx, input);
      }),

    handOver: (bookingId, input) =>
      backend.request({ schema: HandOverSchema, value: input }, DeskBookingDetailsSchema, (record, ctx) => {
        const { db, now, at } = ctx;
        const booking = findOwn(ctx, bookingId);
        // Sent twice: the first record counts.
        if (!HAD_CAR.has(booking.state)) {
          if (now.getTime() < handoverMs(booking)) fail("INVALID_STATE", "It is too early for the handover");
          if (!isCarHere(db, booking)) fail("INVALID_STATE", "Another customer still has the car");
          if (customerOf(db, booking).licenceState !== "APPROVED") fail("LICENCE_NOT_APPROVED", "The driving licence is not approved");
          saveBooking(db, moveBooking({ ...booking, handover: toRecord(record, at) }, "PICKED_UP", at));
          log(ctx, "CAR_HANDED_OVER", booking);
        }
        return toDetails(ctx, bookingId);
      }),

    refuse: (bookingId, input, key) =>
      backend.request({ schema: RefuseHandoverSchema, value: input }, DeskBookingDetailsSchema, ({ reason }, ctx) => {
        const { db, now, at } = ctx;
        const booking = findOwn(ctx, bookingId);
        once(db, key, `refuse-handover:${bookingId}`, () => {
          if (now.getTime() < handoverMs(booking)) fail("INVALID_STATE", "It is too early to refuse the handover");
          saveBooking(db, { ...cancelBooking(db, booking, at), cancelNote: reason });
          log(ctx, "HANDOVER_REFUSED", booking, reason);
          return bookingId;
        });
        return toDetails(ctx, bookingId);
      }),

    takeBack: (bookingId, input) =>
      backend.request({ schema: TakeBackSchema, value: input }, DeskBookingDetailsSchema, (record, ctx) => {
        const { db, at } = ctx;
        const booking = findOwn(ctx, bookingId);
        if (!booking.returned) {
          const { handover } = booking;
          if (handover && record.km < handover.km) fail("VALIDATION_FAILED", "The km are lower than at the handover", { km: "Lower than at the handover" });
          saveBooking(db, moveBooking({ ...booking, returned: toRecord(record, at) }, "RETURNED", at));
          log(ctx, "CAR_RETURNED", booking);
        }
        return toDetails(ctx, bookingId);
      }),

    previewInspection: (bookingId, input) =>
      backend.request({ schema: InspectCarSchema, value: input }, DepositSchema, ({ damage }, ctx) => {
        const booking = findOwn(ctx, bookingId);
        if (booking.state !== "RETURNED") fail("INVALID_STATE", "Only a returned car can be inspected");
        return chargeDeposit(ctx.db, booking, damage, ctx.at);
      }),

    inspect: (bookingId, input, key) =>
      backend.request({ schema: InspectCarSchema, value: input }, DeskBookingDetailsSchema, ({ damage }, ctx) => {
        const booking = findOwn(ctx, bookingId);
        once(ctx.db, key, `inspect:${bookingId}`, () => {
          inspectCar(ctx.db, booking, damage, ctx.at);
          log(ctx, "CAR_INSPECTED", booking);
          return bookingId;
        });
        return toDetails(ctx, bookingId);
      }),
  };
}
