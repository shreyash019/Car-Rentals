import { z } from "zod";
import { IdSchema, PaiseSchema, PlaceSchema, TimeRangeSchema } from "./common";
import { CheckStateSchema } from "./states";

export const VehicleTypeSchema = z.enum(["HATCHBACK", "SEDAN", "SUV", "PREMIUM"]);
export type VehicleType = z.infer<typeof VehicleTypeSchema>;

export const VehicleSchema = z.object({
  id: IdSchema,
  partnerId: IdSchema,
  centreId: IdSchema,
  name: z.string(),
  type: VehicleTypeSchema,
  plate: z.string(),
  year: z.int(),
  seats: z.int().positive(),
  transmission: z.enum(["MANUAL", "AUTOMATIC"]),
  fuel: z.enum(["PETROL", "DIESEL", "CNG", "ELECTRIC"]),
  /** 0 = no ratings yet. */
  rating: z.number().min(0).max(5),
  /** Self-drive price for one day. */
  dailyRatePaise: PaiseSchema,
  imageUrls: z.array(z.string()),
  state: CheckStateSchema,
  rejectionReason: z.string().optional(),
});
export type Vehicle = z.infer<typeof VehicleSchema>;

const ClockTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const CentreSchema = z.object({
  id: IdSchema,
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  place: PlaceSchema,
  /** Local time, 24-hour clock. */
  opensAt: ClockTimeSchema,
  closesAt: ClockTimeSchema,
});
export type Centre = z.infer<typeof CentreSchema>;

/**
 * Only approved vehicles of approved partners are returned. With `range`, only those free for the whole time, at a centre that is
 * open at the start and at the end.
 */
export const VehicleSearchSchema = z.object({
  centreId: IdSchema.optional(),
  type: VehicleTypeSchema.optional(),
  range: TimeRangeSchema.optional(),
});
export type VehicleSearch = z.infer<typeof VehicleSearchSchema>;
