import { z } from "zod";
import { DepositSchema, BookingSchema, BookingDetailsSchema, VehicleSummarySchema } from "./booking";
import { PaymentRecordSchema, OfferSchema } from "./account";
import { PhoneSchema } from "./auth";
import { IdSchema, PaiseSchema, UtcDateTimeSchema } from "./common";
import { CentreSchema, VehicleSchema } from "./fleet";
import { MoneyTotalsSchema, MoneyWeeksSchema, PayeeSchema } from "./money";
import { CustomerSchema, DocumentRecordSchema, DriverSchema, PartnerSchema } from "./people";
import { RatesSchema } from "./pricing";
import { SupportRequestSchema } from "./support";

// Everything an admin sees or changes. Every change is written to the history in the same step.

/** Written by an admin or centre staff, read by the person it is about. */
export const ReasonSchema = z.string().trim().min(10).max(300);

// --- People and cars ---

const documents = z.array(DocumentRecordSchema);

export const AdminPartnerSchema = z.object({
  partner: PartnerSchema,
  documents,
  vehicleCount: z.int().nonnegative(),
  driverCount: z.int().nonnegative(),
});
export type AdminPartner = z.infer<typeof AdminPartnerSchema>;

export const AdminDriverSchema = z.object({ driver: DriverSchema, partnerName: z.string(), documents });
export type AdminDriver = z.infer<typeof AdminDriverSchema>;

export const AdminVehicleSchema = z.object({ vehicle: VehicleSchema, partnerName: z.string(), centreName: z.string(), documents });
export type AdminVehicle = z.infer<typeof AdminVehicleSchema>;

/** `documents` holds the driving licence, if there is one. */
export const AdminCustomerSchema = z.object({ customer: CustomerSchema, bookingCount: z.int().nonnegative(), documents });
export type AdminCustomer = z.infer<typeof AdminCustomerSchema>;

/** Not a state: a check says if someone may start, a block stops them later. Blocking a customer, driver or partner needs a reason. */
export const SetBlockedSchema = z.object({
  subject: z.object({ type: z.enum(["PARTNER", "DRIVER", "CUSTOMER"]), id: IdSchema }),
  /** null takes the block away. */
  reason: ReasonSchema.nullable(),
});
export type SetBlocked = z.infer<typeof SetBlockedSchema>;

// --- Checks ---

const check = {
  /** The same as the ID of the partner, driver, car or customer. */
  id: IdSchema,
  sentAt: UtcDateTimeSchema.optional(),
};
export const AdminCheckSchema = z.discriminatedUnion("type", [
  z.object({ ...check, type: z.literal("PARTNER"), ...AdminPartnerSchema.shape }),
  z.object({ ...check, type: z.literal("DRIVER"), ...AdminDriverSchema.shape }),
  z.object({ ...check, type: z.literal("VEHICLE"), ...AdminVehicleSchema.shape }),
  z.object({ ...check, type: z.literal("CUSTOMER"), ...AdminCustomerSchema.shape }),
]);
export type AdminCheck = z.infer<typeof AdminCheckSchema>;

/** Saying no needs a reason. */
export const DecideCheckSchema = z.discriminatedUnion("isApproved", [
  z.object({ isApproved: z.literal(true) }),
  z.object({ isApproved: z.literal(false), reason: ReasonSchema }),
]);
export type DecideCheck = z.infer<typeof DecideCheckSchema>;

// --- Bookings and money ---

const customer = CustomerSchema.pick({ id: true, name: true });

/** The start code is left out: only the customer needs it. */
export const AdminBookingSchema = z.object({
  booking: BookingSchema,
  customer,
  vehicle: VehicleSummarySchema.optional(),
  driverName: z.string().optional(),
});
export type AdminBooking = z.infer<typeof AdminBookingSchema>;

export const AdminBookingDetailsSchema = z.object({
  ...BookingDetailsSchema.shape,
  customer: CustomerSchema.pick({ id: true, name: true, email: true, phone: true }),
  partner: PartnerSchema.pick({ id: true, name: true }).optional(),
});
export type AdminBookingDetails = z.infer<typeof AdminBookingDetailsSchema>;

/** The customer sees the reason. */
export const CancelForCustomerSchema = z.object({ reason: ReasonSchema });
export type CancelForCustomer = z.infer<typeof CancelForCustomerSchema>;

export const AdminPaymentSchema = z.object({ ...PaymentRecordSchema.shape, customer });
export type AdminPayment = z.infer<typeof AdminPaymentSchema>;

export const AdminDepositSchema = z.object({ deposit: DepositSchema, vehicle: VehicleSummarySchema, customer });
export type AdminDeposit = z.infer<typeof AdminDepositSchema>;

/** Where the money of all finished and paid bookings went. */
export const PlatformSplitSchema = z
  .object({
    totalPaise: PaiseSchema,
    feePaise: PaiseSchema,
    /** The agreed part of the deposits. */
    depositKeptPaise: PaiseSchema,
    partnersPaise: PaiseSchema,
    taxPaise: PaiseSchema,
  })
  .refine((s) => s.feePaise + s.depositKeptPaise + s.partnersPaise + s.taxPaise === s.totalPaise, { message: "The parts must add up to the total", path: ["totalPaise"] });
export type PlatformSplit = z.infer<typeof PlatformSplitSchema>;

export const PlatformDebtSchema = z
  .object({ totalPaise: PaiseSchema, partnersPaise: PaiseSchema, taxPaise: PaiseSchema, refundsPaise: PaiseSchema })
  .refine((d) => d.partnersPaise + d.taxPaise + d.refundsPaise === d.totalPaise, { message: "The parts must add up to the total", path: ["totalPaise"] });
export type PlatformDebt = z.infer<typeof PlatformDebtSchema>;

export const PlatformEarningsSchema = z.object({
  /** Part of the price that the platform keeps. 100 basis points = 1%. */
  feeBps: z.int().min(0).max(10_000),
  /** Platform fees of finished bookings. Pending until the customer has paid. */
  totals: MoneyTotalsSchema,
  weeks: MoneyWeeksSchema,
  split: PlatformSplitSchema,
  owed: PlatformDebtSchema,
  /** What customers still have to pay for finished bookings. */
  unpaidPaise: PaiseSchema,
  /** Deposits of running rentals. They belong to the customers. */
  depositsHeldPaise: PaiseSchema,
  partners: z.array(PayeeSchema),
});
export type PlatformEarnings = z.infer<typeof PlatformEarningsSchema>;

// --- Settings ---

const LOWEST_RATE_PAISE = 1_00;
/** Used for new prices only. Prices that a customer has already seen or booked stay. */
export const SaveRatesSchema = RatesSchema.refine(
  ({ cab, hourly }) => [...Object.values(cab), ...Object.values(hourly)].every((rate) => Object.values(rate).every((paise) => paise >= LOWEST_RATE_PAISE)),
  { message: "Every rate must be at least ₹1" },
);
export type SaveRates = z.infer<typeof SaveRatesSchema>;

export const CentreInputSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    address: z.string().trim().min(5).max(200),
    phone: PhoneSchema,
    ...CentreSchema.pick({ opensAt: true, closesAt: true }).shape,
  })
  .refine((c) => c.opensAt < c.closesAt, { message: "The centre must close after it opens", path: ["closesAt"] });
export type CentreInput = z.infer<typeof CentreInputSchema>;

export const OfferInputSchema = z.object({
  ...OfferSchema.pick({ mode: true, endsAt: true }).shape,
  code: z.string().regex(/^[A-Z0-9]{4,12}$/),
  discountBps: z.int().min(1_00).max(50_00),
  maxDiscountPaise: z.int().min(10_00).max(10_000_00),
});
export type OfferInput = z.infer<typeof OfferInputSchema>;

// --- Problems of customers ---

export const AdminSupportRequestSchema = z.object({
  request: SupportRequestSchema,
  customer: CustomerSchema.pick({ id: true, name: true, email: true, phone: true }),
});
export type AdminSupportRequest = z.infer<typeof AdminSupportRequestSchema>;

// --- History ---

export const AuditActionSchema = z.enum([
  "CHECK_APPROVED",
  "CHECK_REJECTED",
  "BLOCKED",
  "UNBLOCKED",
  "BOOKING_CANCELLED",
  "RATES_CHANGED",
  "CENTRE_CHANGED",
  "OFFER_CREATED",
  "OFFER_ENDED",
  "PROBLEM_ANSWERED",
  "PROBLEM_CLOSED",
  "CAR_READY",
  "CAR_HANDED_OVER",
  "HANDOVER_REFUSED",
  "CAR_RETURNED",
  "CAR_INSPECTED",
]);
export type AuditAction = z.infer<typeof AuditActionSchema>;

const AuditValueSchema = z.union([z.string(), z.number()]);
export const AuditChangeSchema = z.object({
  /** Path in the changed data, e.g. "cab.SEDAN.perKmPaise". */
  field: z.string(),
  from: AuditValueSchema,
  to: AuditValueSchema,
});
export type AuditChange = z.infer<typeof AuditChangeSchema>;

export const AuditSubjectSchema = z.object({
  type: z.enum(["PARTNER", "DRIVER", "VEHICLE", "CUSTOMER", "BOOKING", "RATES", "CENTRE", "OFFER", "PROBLEM"]),
  id: IdSchema,
  /** As it was then, e.g. "Blue Lotus Cars". */
  name: z.string(),
});
export type AuditSubject = z.infer<typeof AuditSubjectSchema>;

/** One thing an admin or centre staff did. It never changes and is never deleted. */
export const AuditEntrySchema = z.object({
  id: IdSchema,
  at: UtcDateTimeSchema,
  userId: IdSchema,
  userName: z.string(),
  action: AuditActionSchema,
  subject: AuditSubjectSchema,
  reason: z.string().optional(),
  changes: z.array(AuditChangeSchema),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;
