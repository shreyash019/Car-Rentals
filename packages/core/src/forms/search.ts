import { z } from "zod";

// One schema for the search form and for the link. Every value is text, as in a URL.
// Times are local to the city, like "2027-01-12T10:00".

const place = (message: string) => z.string().min(1, message);
const localTime = (message: string) =>
  z
    .string()
    .regex(/^[\d-]+T[\d:]+$/, message)
    // precision -1: no seconds. Also refuses dates that don't exist, like 31 February.
    .pipe(z.iso.datetime({ local: true, precision: -1, error: message }));

/** Links can be edited by hand, so check a time before giving it to a date picker. */
export const isLocalTime = (text: string): boolean => localTime("").safeParse(text).success;

const LENGTH = "Choose a length from the list";
const HOURS_24 = 24 * 60;
/** Half hours up to one day, then whole days up to 30. */
const isLength = (minutes: number) => minutes >= 60 && minutes <= 30 * HOURS_24 && minutes % (minutes <= HOURS_24 ? 30 : HOURS_24) === 0;

export const cabSearchSchema = z
  .object({ pickup: place("Choose a pickup place"), drop: place("Choose a drop place") })
  .refine((s) => s.pickup !== s.drop, { message: "Choose a different place from the pickup", path: ["drop"] });
export type CabSearchForm = z.input<typeof cabSearchSchema>;
export type CabSearch = z.output<typeof cabSearchSchema>;

export const hourlySearchSchema = z.object({
  pickup: place("Choose a pickup place"),
  start: localTime("Choose a start date and time"),
  minutes: z
    .string()
    .min(1, "Choose how long you need the car")
    .transform(Number)
    .refine(isLength, LENGTH),
  km: z
    .string()
    .min(1, "Enter the distance you expect to drive")
    .transform(Number)
    .pipe(z.int("Enter a whole number").min(1, "Enter at least 1 km").max(10_000, "Enter 10,000 km or less")),
});
export type HourlySearchForm = z.input<typeof hourlySearchSchema>;
export type HourlySearch = z.output<typeof hourlySearchSchema>;

export const selfDriveSearchSchema = z
  .object({
    /** Empty = any centre. */
    centre: z.string(),
    start: localTime("Choose a pick-up date and time"),
    end: localTime("Choose a return date and time"),
  })
  // Text in this format sorts in time order.
  .refine((s) => s.start < s.end, { message: "The return must be after the pick-up", path: ["end"] });
export type SelfDriveSearchForm = z.input<typeof selfDriveSearchSchema>;
export type SelfDriveSearch = z.output<typeof selfDriveSearchSchema>;
