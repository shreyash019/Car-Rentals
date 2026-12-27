import { z } from "zod";
import { IdSchema, PaiseSchema, PlaceSchema, PointSchema, TimeRangeSchema, UtcDateTimeSchema } from "./common";
import { VehicleTypeSchema } from "./fleet";

export const PriceLineCodeSchema = z.enum([
  "BASE_FARE",
  "DISTANCE",
  "TIME",
  "RENTAL",
  "SECURITY_DEPOSIT",
  "TAX",
]);
export type PriceLineCode = z.infer<typeof PriceLineCodeSchema>;

export const PriceLineSchema = z.object({
  code: PriceLineCodeSchema,
  amountPaise: PaiseSchema,
  /** How the amount was worked out, e.g. 12 KM at ₹14. Left out for fixed amounts. */
  quantity: z.number().positive().optional(),
  unit: z.enum(["KM", "HOUR", "DAY"]).optional(),
  unitPricePaise: PaiseSchema.optional(),
});
export type PriceLine = z.infer<typeof PriceLineSchema>;

export const PriceSchema = z
  .object({ lines: z.array(PriceLineSchema).min(1), totalPaise: PaiseSchema })
  .refine((p) => p.lines.reduce((sum, l) => sum + l.amountPaise, 0) === p.totalPaise, {
    message: "Total must equal the sum of the lines",
    path: ["totalPaise"],
  });
export type Price = z.infer<typeof PriceSchema>;

/** 100 basis points = 1%. */
const BasisPointsSchema = z.int().min(0).max(10_000);

/** Taken from the deposit when a self-drive car comes back late or with less fuel. */
export const ReturnFeesSchema = z.object({
  /** For each day that has started after the agreed time. */
  latePerDayPaise: PaiseSchema,
  /** For each missing eighth of a tank, or of the battery. */
  fuelPerEighthPaise: PaiseSchema,
});
export type ReturnFees = z.infer<typeof ReturnFeesSchema>;

export const RatesSchema = z.object({
  cab: z.record(VehicleTypeSchema, z.object({ basePaise: PaiseSchema, perKmPaise: PaiseSchema })),
  hourly: z.record(VehicleTypeSchema, z.object({ perKmPaise: PaiseSchema, perHourPaise: PaiseSchema })),
  selfDriveDepositPaise: PaiseSchema,
  depositDeductionBps: BasisPointsSchema,
  returnFees: ReturnFeesSchema,
  taxBps: BasisPointsSchema,
});
export type Rates = z.infer<typeof RatesSchema>;

// --- Quote requests ---

export const CabQuoteRequestSchema = z.object({ pickup: PlaceSchema, drop: PlaceSchema });
export type CabQuoteRequest = z.infer<typeof CabQuoteRequestSchema>;

/** The way from the pickup to the drop, for the map. */
export const TripRouteSchema = z.object({
  points: z.array(PointSchema).min(2),
  /** A straight line, because the roads aren't known. */
  isApproximate: z.boolean(),
});
export type TripRoute = z.infer<typeof TripRouteSchema>;

const MINUTE_MS = 60_000;

export const HourlyQuoteRequestSchema = z.object({
  pickup: PlaceSchema,
  /** 1 hour to 30 days, in steps of 30 minutes. */
  range: TimeRangeSchema.refine(
    ({ start, end }) => {
      const minutes = (Date.parse(end) - Date.parse(start)) / MINUTE_MS;
      return minutes >= 60 && minutes <= 30 * 24 * 60 && minutes % 30 === 0;
    },
    { message: "Choose 1 hour to 30 days, in 30-minute steps", path: ["end"] },
  ),
  expectedKm: z.int().positive().max(10_000),
});
export type HourlyQuoteRequest = z.infer<typeof HourlyQuoteRequestSchema>;

export const SelfDriveQuoteRequestSchema = z.object({ vehicleId: IdSchema, range: TimeRangeSchema });
export type SelfDriveQuoteRequest = z.infer<typeof SelfDriveQuoteRequestSchema>;

// --- Quotes ---

const QuoteBase = { id: IdSchema, price: PriceSchema, expiresAt: UtcDateTimeSchema };

export const CabQuoteSchema = z.object({
  ...QuoteBase,
  mode: z.literal("CAB"),
  request: CabQuoteRequestSchema,
  vehicleType: VehicleTypeSchema,
  distanceKm: z.number().positive(),
  /** Minutes until a car can reach the pickup point. */
  etaMinutes: z.int().positive(),
});
export type CabQuote = z.infer<typeof CabQuoteSchema>;

export const HourlyQuoteSchema = z.object({
  ...QuoteBase,
  mode: z.literal("HOURLY"),
  request: HourlyQuoteRequestSchema,
  vehicleType: VehicleTypeSchema,
});
export type HourlyQuote = z.infer<typeof HourlyQuoteSchema>;

export const SelfDriveQuoteSchema = z.object({
  ...QuoteBase,
  mode: z.literal("SELF_DRIVE"),
  request: SelfDriveQuoteRequestSchema,
  depositPaise: PaiseSchema,
  /** Kept from the deposit when the car comes back. */
  depositDeductionPaise: PaiseSchema,
  returnFees: ReturnFeesSchema,
});
export type SelfDriveQuote = z.infer<typeof SelfDriveQuoteSchema>;

export const QuoteSchema = z.discriminatedUnion("mode", [CabQuoteSchema, HourlyQuoteSchema, SelfDriveQuoteSchema]);
export type Quote = z.infer<typeof QuoteSchema>;
