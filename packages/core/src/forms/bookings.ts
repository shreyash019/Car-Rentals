import { RentalModeSchema } from "@car-rentals/contracts";
import { z } from "zod";
import { pageNumber } from "./page";

/** Part of the booking list, as in the link. */
export const bookingFilterSchema = z.object({
  tab: z.enum(["active", "upcoming", "past"]).catch("active"),
  mode: RentalModeSchema.or(z.literal("")).catch(""),
  page: pageNumber,
});
export type BookingFilters = z.output<typeof bookingFilterSchema>;
export type BookingTab = BookingFilters["tab"];
