import { VehicleSchema, VehicleTypeSchema } from "@car-rentals/contracts";
import { z } from "zod";
import { pageNumber } from "./page";

// Filters live in the link. Anything unknown there means "any".

const any = z.literal("");
export const carFilterSchema = z.object({
  type: VehicleTypeSchema.or(any).catch(""),
  gearbox: VehicleSchema.shape.transmission.or(any).catch(""),
  fuel: VehicleSchema.shape.fuel.or(any).catch(""),
  /** At least this many. */
  seats: z.enum(["", "7"]).catch(""),
  sort: z.enum(["price", "price-high", "rating"]).catch("price"),
  page: pageNumber,
});
export type CarFilters = z.output<typeof carFilterSchema>;
export type CarFilterName = Exclude<keyof CarFilters, "page">;
