import { z } from "zod";

export const IdSchema = z.string().min(1);

/** Money: a whole number in paise. ₹1 = 100 paise. */
export const PaiseSchema = z.int().nonnegative();

/** UTC time, e.g. "2026-12-27T10:00:00.000Z". */
export const UtcDateTimeSchema = z.iso.datetime();

export const TimeRangeSchema = z
  .object({ start: UtcDateTimeSchema, end: UtcDateTimeSchema })
  .refine((r) => Date.parse(r.start) < Date.parse(r.end), { message: "End must be after start", path: ["end"] });
export type TimeRange = z.infer<typeof TimeRangeSchema>;

export const PlaceSchema = z.object({
  label: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Place = z.infer<typeof PlaceSchema>;
