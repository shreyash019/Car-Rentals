import { z } from "zod";
import { PhoneSchema, RegisterSchema } from "./auth";
import { CabBookingSchema, DriverSummarySchema, HourlyBookingSchema, SelfDriveBookingSchema, VehicleSummarySchema } from "./booking";
import { IdSchema, PaiseSchema, TimeRangeSchema, UtcDateTimeSchema } from "./common";
import { VehicleSchema } from "./fleet";
import { MoneyTotalsSchema, MoneyWeeksSchema, PayeeSchema } from "./money";
import { DocumentRecordSchema, DriverSchema, PartnerSchema } from "./people";
import { RentalModeSchema } from "./states";

// Everything a partner sees or changes. The backend always takes the partner from the login, never from the request.

// --- Business, cars and drivers. Each has papers, and is checked before it can be used. ---

export const PartnerAccountSchema = z.object({ partner: PartnerSchema, documents: z.array(DocumentRecordSchema) });
export type PartnerAccount = z.infer<typeof PartnerAccountSchema>;

export const UpdateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(100),
  contactName: z.string().trim().min(2).max(100),
  phone: PhoneSchema,
  address: z.string().trim().min(5).max(200),
});
export type UpdateBusiness = z.infer<typeof UpdateBusinessSchema>;

export const PartnerVehicleSchema = z.object({ vehicle: VehicleSchema, documents: z.array(DocumentRecordSchema) });
export type PartnerVehicle = z.infer<typeof PartnerVehicleSchema>;

/** Capital letters, digits and single spaces, e.g. "XX 00 CR 0001". */
const PlateSchema = z.string().regex(/^(?=.{4,15}$)[A-Z0-9]+( [A-Z0-9]+)*$/);

export const VehicleInputSchema = z.object({
  ...VehicleSchema.pick({ type: true, transmission: true, fuel: true, centreId: true }).shape,
  name: z.string().trim().min(2).max(60),
  plate: PlateSchema,
  year: z.int().min(2000).max(2100),
  seats: z.int().min(2).max(9),
  dailyRatePaise: PaiseSchema.min(100_00).max(100_000_00),
});
export type VehicleInput = z.infer<typeof VehicleInputSchema>;

export const PartnerDriverSchema = z.object({ driver: DriverSchema, documents: z.array(DocumentRecordSchema) });
export type PartnerDriver = z.infer<typeof PartnerDriverSchema>;

/** The email becomes the login of the driver, so it can't be changed later. */
export const DriverInputSchema = RegisterSchema.pick({ name: true, email: true, phone: true });
export type DriverInput = z.infer<typeof DriverInputSchema>;
export const UpdateDriverSchema = DriverInputSchema.omit({ email: true });
export type UpdateDriver = z.infer<typeof UpdateDriverSchema>;

/** Something an admin checks. */
export const CheckSubjectSchema = z.object({ type: z.enum(["PARTNER", "DRIVER", "VEHICLE"]), id: IdSchema });
export type CheckSubject = z.infer<typeof CheckSubjectSchema>;

/** Papers that must be there before something can be sent for a check. */
export const REQUIRED_DOCUMENTS: Record<CheckSubject["type"], readonly z.infer<typeof DocumentRecordSchema>["kind"][]> = {
  PARTNER: ["BUSINESS_REGISTRATION"],
  DRIVER: ["DRIVING_LICENCE"],
  VEHICLE: ["VEHICLE_REGISTRATION", "INSURANCE"],
};

/** Adds a paper, or replaces the one of the same kind. The demo sends only the file name. */
export const SaveDocumentSchema = z.object({
  subject: CheckSubjectSchema,
  kind: DocumentRecordSchema.shape.kind,
  fileName: z.string().min(1).max(200),
});
export type SaveDocument = z.infer<typeof SaveDocumentSchema>;

// --- Days when the partner keeps a car ---

export const BlockTimeSchema = z.object({ vehicleId: IdSchema, range: TimeRangeSchema });
export type BlockTime = z.infer<typeof BlockTimeSchema>;
export const BlockedTimeSchema = z.object({ ...BlockTimeSchema.shape, id: IdSchema });
export type BlockedTime = z.infer<typeof BlockedTimeSchema>;

/** From now on, earliest first. */
export const VehicleAvailabilitySchema = z.object({
  /** By customers. */
  booked: z.array(TimeRangeSchema),
  /** By the partner. */
  blocked: z.array(BlockedTimeSchema),
});
export type VehicleAvailability = z.infer<typeof VehicleAvailabilitySchema>;

// --- Work and money ---

const about = {
  /** The customer's first name only. */
  customerName: z.string(),
  vehicle: VehicleSummarySchema,
  driver: DriverSummarySchema.optional(),
};
/** One booking of one of the partner's cars. The start code is missing on purpose. */
export const PartnerBookingSchema = z.discriminatedUnion("mode", [
  z.object({ ...CabBookingSchema.pick({ id: true, mode: true, state: true, range: true, timeline: true, pickup: true, drop: true }).shape, ...about }),
  z.object({ ...HourlyBookingSchema.pick({ id: true, mode: true, state: true, range: true, timeline: true, pickup: true }).shape, ...about }),
  z.object({ ...SelfDriveBookingSchema.pick({ id: true, mode: true, state: true, range: true, timeline: true, centreId: true }).shape, ...about }),
]);
export type PartnerBooking = z.infer<typeof PartnerBookingSchema>;

const amounts = {
  /** Paid by the customer, without tax and deposit. */
  basePaise: PaiseSchema,
  /** Kept by the platform, from the base. */
  feePaise: PaiseSchema,
  /** Late return, fuel and damage. The platform keeps nothing of it. */
  extraChargesPaise: PaiseSchema,
  /** What the partner gets. */
  amountPaise: PaiseSchema,
};
type Amounts = z.infer<z.ZodObject<typeof amounts>>;
const isSum = (e: Amounts) => e.basePaise - e.feePaise + e.extraChargesPaise === e.amountPaise;
const sumError = { message: "The amount must match its parts", path: ["amountPaise"] };

export const EarningAmountsSchema = z.object(amounts).refine(isSum, sumError);
export type EarningAmounts = z.infer<typeof EarningAmountsSchema>;

/** What the partner got for one booking. It appears when the booking is over and everything is paid. */
export const EarningSchema = z
  .object({ ...amounts, bookingId: IdSchema, mode: RentalModeSchema, vehicle: VehicleSummarySchema, earnedAt: UtcDateTimeSchema })
  .refine(isSum, sumError);
export type Earning = z.infer<typeof EarningSchema>;

/** Everything earned in one week, Monday to Sunday in the city. */
export const PayoutSchema = z.object({
  id: IdSchema,
  range: TimeRangeSchema,
  amountPaise: PaiseSchema,
  state: z.enum(["PLANNED", "PAID"]),
  /** When it was or will be paid. */
  payAt: UtcDateTimeSchema,
});
export type Payout = z.infer<typeof PayoutSchema>;

/** Where the money of all earned bookings went. Without tax and deposits. */
export const PartnerSplitSchema = z
  .object({ totalPaise: PaiseSchema, keptPaise: PaiseSchema, driversPaise: PaiseSchema, feePaise: PaiseSchema })
  .refine((s) => s.keptPaise + s.driversPaise + s.feePaise === s.totalPaise, { message: "The parts must add up to the total", path: ["totalPaise"] });
export type PartnerSplit = z.infer<typeof PartnerSplitSchema>;

export const EarningsSchema = z
  .object({
    /** Part the platform keeps. 100 basis points = 1%. */
    feeBps: z.int().min(0).max(10_000),
    /** Newest first. */
    earnings: z.array(EarningSchema),
    /** Newest first. */
    payouts: z.array(PayoutSchema),
    totals: MoneyTotalsSchema,
    weeks: MoneyWeeksSchema,
    split: PartnerSplitSchema,
    /** What the drivers get from the partner. A trip counts when it is finished, even before the customer has paid. */
    drivers: z.array(PayeeSchema),
    /** What the partner has to pay to all drivers now. */
    owedToDriversPaise: PaiseSchema,
    /** An estimate for bookings that aren't finished or paid yet. */
    expectedPaise: PaiseSchema,
  })
  .refine((e) => e.drivers.reduce((sum, d) => sum + d.owedPaise, 0) === e.owedToDriversPaise, { message: "The sum must match the drivers", path: ["owedToDriversPaise"] });
export type Earnings = z.infer<typeof EarningsSchema>;

export const PartnerBookingDetailsSchema = z.object({
  booking: PartnerBookingSchema,
  /** An estimate until `earnedAt` is set. Missing when the booking earns nothing. */
  amounts: EarningAmountsSchema.optional(),
  /** Part of the amount that the partner pays to the driver. Missing without a driver. */
  driverSharePaise: PaiseSchema.optional(),
  earnedAt: UtcDateTimeSchema.optional(),
});
export type PartnerBookingDetails = z.infer<typeof PartnerBookingDetailsSchema>;
