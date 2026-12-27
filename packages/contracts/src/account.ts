import { z } from "zod";
import { DepositSchema, PaymentSchema } from "./booking";
import { IdSchema, PaiseSchema, TimeRangeSchema, UtcDateTimeSchema } from "./common";
import { RentalModeSchema } from "./states";

/** One payment, with enough about its booking to recognise it. */
export const PaymentRecordSchema = z.object({
  payment: PaymentSchema,
  mode: RentalModeSchema,
  range: TimeRangeSchema,
  deposit: DepositSchema.optional(),
});
export type PaymentRecord = z.infer<typeof PaymentRecordSchema>;

/** Booking states a customer gets a message about. */
export const NotifiedBookingStateSchema = z.enum([
  "CONFIRMED",
  "DRIVER_ASSIGNED",
  "DRIVER_ARRIVED",
  "READY_FOR_PICKUP",
  "OVERDUE",
  "COMPLETED",
  "NO_DRIVER_FOUND",
  "EXPIRED",
  "CANCELLED",
  "NO_SHOW",
]);
export type NotifiedBookingState = z.infer<typeof NotifiedBookingStateSchema>;

const notificationBase = { id: IdSchema, createdAt: UtcDateTimeSchema, isRead: z.boolean() };
const aboutBooking = { bookingId: IdSchema, mode: RentalModeSchema, startsAt: UtcDateTimeSchema };

/** What happened. The words are chosen where it is shown. */
export const NotificationSchema = z.discriminatedUnion("type", [
  z.object({ ...notificationBase, ...aboutBooking, type: z.literal("BOOKING"), state: NotifiedBookingStateSchema }),
  z.object({ ...notificationBase, ...aboutBooking, type: z.literal("PAYMENT"), result: z.enum(["PAID", "FAILED", "REFUNDED"]), amountPaise: PaiseSchema }),
  z.object({ ...notificationBase, type: z.literal("LICENCE"), result: z.enum(["APPROVED", "REJECTED"]) }),
  /** Someone answered a problem that the customer reported. */
  z.object({ ...notificationBase, type: z.literal("SUPPORT"), requestId: IdSchema }),
]);
export type Notification = z.infer<typeof NotificationSchema>;

export const MarkReadSchema = z.object({ notificationIds: z.array(IdSchema).min(1).max(500) });
export type MarkRead = z.infer<typeof MarkReadSchema>;

/** Messages on the website are always shown. These are the extra ways, which need a yes. */
export const NotificationPreferencesSchema = z.object({
  /** Booking and payment messages by email. */
  email: z.boolean(),
  /** Booking and payment messages by SMS. */
  sms: z.boolean(),
  /** News about offers. */
  offers: z.boolean(),
});
export type NotificationPreferences = z.infer<typeof NotificationPreferencesSchema>;

export const OfferSchema = z.object({
  id: IdSchema,
  code: z.string().min(1),
  mode: RentalModeSchema,
  /** 100 basis points = 1%. */
  discountBps: z.int().positive().max(10_000),
  maxDiscountPaise: PaiseSchema,
  endsAt: UtcDateTimeSchema,
});
export type Offer = z.infer<typeof OfferSchema>;
