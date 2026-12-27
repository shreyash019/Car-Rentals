import { OfferInputSchema, RentalModeSchema, VehicleTypeSchema } from "@car-rentals/contracts";
import { z } from "zod";
import { phoneFields } from "./auth";
import { bookingFilterSchema } from "./bookings";
import { pageNumber } from "./page";

// What admins type. The backend checks everything again.

const searchText = z.string().trim().max(60).catch("");

/** Part of a list, as in the link. `show` is one of the groups of that list. */
export const adminFilterSchema = z.object({ q: searchText, show: z.string().catch(""), page: pageNumber });
export type AdminFilters = z.output<typeof adminFilterSchema>;
export const adminBookingFilterSchema = z.object({ ...bookingFilterSchema.shape, q: searchText });
export type AdminBookingFilters = z.output<typeof adminBookingFilterSchema>;

/** For saying no, for blocking and for cancelling. The person reads it. */
export const reasonFormSchema = z.object({
  reason: z.string().trim().min(10, "Write a reason of at least 10 characters").max(300, "Use 300 characters or fewer"),
});
export type ReasonForm = z.infer<typeof reasonFormSchema>;

const NUMBER = /^\d+(\.\d{1,2})?$/;
const rupees = (lowest: number, highest: number, message: string) =>
  z
    .string()
    .trim()
    .regex(NUMBER, "Enter an amount in rupees, like 14 or 14.50")
    .refine((value) => Number(value) >= lowest && Number(value) <= highest, message);
const percent = (lowest: number, highest: number) =>
  z
    .string()
    .trim()
    .regex(NUMBER, "Enter a percentage, like 2 or 2.5")
    .refine((value) => Number(value) >= lowest && Number(value) <= highest, `Choose from ${lowest} to ${highest}`);

const rate = rupees(1, 100_000, "Choose from ₹1 to ₹1,00,000");
/** Amounts are text, as in the page. The service turns them into paise. */
export const ratesFormSchema = z.object({
  cab: z.record(VehicleTypeSchema, z.object({ base: rate, perKm: rate })),
  hourly: z.record(VehicleTypeSchema, z.object({ perHour: rate, perKm: rate })),
  deposit: rupees(0, 100_000, "Choose up to ₹1,00,000"),
  depositKept: percent(0, 100),
  lateFee: rupees(0, 100_000, "Choose up to ₹1,00,000"),
  fuelFee: rupees(0, 100_000, "Choose up to ₹1,00,000"),
  tax: percent(0, 100),
});
export type RatesForm = z.infer<typeof ratesFormSchema>;

const clock = z.string().regex(/^\d{2}:\d{2}$/, "Enter a time");
export const centreFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the name of the centre").max(60, "This name is too long"),
    address: z.string().trim().min(5, "Enter the full address").max(200, "This address is too long"),
    ...phoneFields,
    opensAt: clock,
    closesAt: clock,
  })
  .refine((c) => c.opensAt < c.closesAt, { message: "Choose a time after the opening time", path: ["closesAt"] });
export type CentreForm = z.infer<typeof centreFormSchema>;

export const offerFormSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((code) => code.toUpperCase())
    .refine((code) => OfferInputSchema.shape.code.safeParse(code).success, "Use 4 to 12 letters and numbers, without spaces"),
  mode: z.string().min(1, "Choose a kind of booking").pipe(RentalModeSchema),
  discount: percent(1, 50),
  maxDiscount: rupees(10, 10_000, "Choose from ₹10 to ₹10,000"),
  /** "2027-01-31". The code works until the end of this day. */
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the last day"),
});
export type OfferFormValues = Record<keyof z.input<typeof offerFormSchema>, string>;
export type OfferForm = z.output<typeof offerFormSchema>;
