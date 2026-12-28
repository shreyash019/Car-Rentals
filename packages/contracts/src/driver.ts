import { z } from "zod";
import { CabBookingSchema, HourlyBookingSchema, VehicleSummarySchema } from "./booking";
import { IdSchema, PaiseSchema, PlaceSchema, UtcDateTimeSchema } from "./common";
import { MoneyTotalsSchema, MoneyWeeksSchema } from "./money";
import { PayoutSchema } from "./partner";
import { DocumentRecordSchema, DriverSchema } from "./people";
import { RentalModeSchema } from "./states";

// Everything a driver sees or does. The backend always takes the driver from the login, never from the request.

export const DriverAccountSchema = z.object({
  driver: DriverSchema,
  partnerName: z.string(),
  documents: z.array(DocumentRecordSchema),
});
export type DriverAccount = z.infer<typeof DriverAccountSchema>;

export const SetOnlineSchema = z.object({ isOnline: z.boolean() });
export type SetOnline = z.infer<typeof SetOnlineSchema>;

/** Adds the licence, or replaces it. The demo sends only the file name. */
export const SaveLicenceSchema = z.object({ fileName: z.string().min(1).max(200) });
export type SaveLicence = z.infer<typeof SaveLicenceSchema>;

/** A cab trip that one driver can take now. It says nothing about the customer. */
export const TripRequestSchema = z.object({
  bookingId: IdSchema,
  pickup: PlaceSchema,
  drop: PlaceSchema,
  distanceKm: z.number().positive(),
  /** Minutes to the pickup place. */
  etaMinutes: z.int().nonnegative(),
  vehicle: VehicleSummarySchema,
  /** What the driver gets for the trip. */
  earnPaise: PaiseSchema,
  /** After this, another driver is asked. */
  expiresAt: UtcDateTimeSchema,
});
export type TripRequest = z.infer<typeof TripRequestSchema>;

export const AnswerRequestSchema = z.object({ accept: z.boolean() });
export type AnswerRequest = z.infer<typeof AnswerRequestSchema>;

const about = {
  driverId: IdSchema,
  /** The customer's first name only. */
  customerName: z.string(),
  /** Only from the assignment until the trip ends. */
  customerPhone: z.string().optional(),
  vehicle: VehicleSummarySchema,
};
/** A trip of the driver. The start code is missing on purpose: the driver has to ask for it. */
export const DriverTripSchema = z.discriminatedUnion("mode", [
  z.object({
    ...CabBookingSchema.pick({ id: true, mode: true, state: true, range: true, timeline: true, pickup: true, drop: true, distanceKm: true }).shape,
    ...about,
  }),
  z.object({
    ...HourlyBookingSchema.pick({ id: true, mode: true, state: true, range: true, timeline: true, pickup: true, expectedKm: true }).shape,
    ...about,
    /** The driver can't start the trip before this time. */
    startFrom: UtcDateTimeSchema,
    /** Set when the trip is finished. */
    used: z.object({ minutes: z.int().positive(), km: z.int().positive() }).optional(),
  }),
]);
export type DriverTrip = z.infer<typeof DriverTripSchema>;

export const DriverTripDetailsSchema = z.object({
  trip: DriverTripSchema,
  /** What the driver gets. An estimate until the trip is finished. Missing when it was cancelled. */
  earnPaise: PaiseSchema.optional(),
});
export type DriverTripDetails = z.infer<typeof DriverTripDetailsSchema>;

/** What a driver needs right now. */
export const DriverHomeSchema = z.object({
  driver: DriverSchema,
  request: TripRequestSchema.optional(),
  /** Trips that aren't finished, next one first. */
  trips: z.array(DriverTripSchema),
  /** Finished today, in the city. */
  today: z.object({ trips: z.int().nonnegative(), earnPaise: PaiseSchema }),
});
export type DriverHome = z.infer<typeof DriverHomeSchema>;

/** Typed by the driver, told by the customer. */
export const StartTripSchema = z.object({ startCode: z.string().regex(/^\d{4}$/) });
export type StartTrip = z.infer<typeof StartTripSchema>;

/** Real km, needed for an hourly trip. The backend measures the time. */
export const FinishTripSchema = z.object({ usedKm: z.int().min(1).max(20_000).optional() });
export type FinishTrip = z.infer<typeof FinishTripSchema>;

/** One finished trip. */
export const DriverEarningSchema = z.object({
  bookingId: IdSchema,
  mode: RentalModeSchema,
  vehicle: VehicleSummarySchema,
  amountPaise: PaiseSchema,
  earnedAt: UtcDateTimeSchema,
});
export type DriverEarning = z.infer<typeof DriverEarningSchema>;

export const DriverEarningsSchema = z.object({
  /** The driver's part of what the partner gets. 100 basis points = 1%. */
  shareBps: z.int().min(0).max(10_000),
  /** Newest first. */
  earnings: z.array(DriverEarningSchema),
  /** Newest first. Paid by the partner, not by the platform. */
  payouts: z.array(PayoutSchema),
  totals: MoneyTotalsSchema,
  weeks: MoneyWeeksSchema,
});
export type DriverEarnings = z.infer<typeof DriverEarningsSchema>;
