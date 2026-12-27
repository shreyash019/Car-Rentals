import { VehicleInputSchema, VehicleSchema, VehicleTypeSchema } from "@car-rentals/contracts";
import { z } from "zod";
import { emailField, fullName, phoneFields } from "./auth";

// What partners type. The backend checks everything again.

export const businessFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the name of your business").max(100, "This name is too long"),
  contactName: fullName,
  ...phoneFields,
  address: z.string().trim().min(5, "Enter the full address").max(200, "This address is too long"),
});
export type BusinessForm = z.infer<typeof businessFormSchema>;

const LOWEST_PRICE = 100;
const HIGHEST_PRICE = 100_000;

const choice = (message: string) => z.string().min(1, message);

/** Every field is text, as in the page. The service turns it into numbers and paise. */
export const carFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the make and model, like Honda City").max(60, "This name is too long"),
  type: choice("Choose a type").pipe(VehicleTypeSchema),
  plate: z
    .string()
    .trim()
    .min(1, "Enter the number plate")
    .transform((plate) => plate.toUpperCase().replace(/\s+/g, " "))
    .refine((plate) => VehicleInputSchema.shape.plate.safeParse(plate).success, "Use 4 to 15 letters and numbers, like XX 00 CR 0001"),
  year: choice("Choose a year"),
  seats: choice("Choose the number of seats"),
  transmission: choice("Choose a gearbox").pipe(VehicleSchema.shape.transmission),
  fuel: choice("Choose a fuel").pipe(VehicleSchema.shape.fuel),
  centreId: choice("Choose a centre"),
  dailyRate: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a price in whole rupees")
    .refine((rate) => Number(rate) >= LOWEST_PRICE && Number(rate) <= HIGHEST_PRICE, "Choose a price from ₹100 to ₹1,00,000"),
});
/** Before the check, a choice can still be empty. */
export type CarFormInput = Record<keyof z.input<typeof carFormSchema>, string>;
export type CarForm = z.output<typeof carFormSchema>;

export const driverFormSchema = z.object({ name: fullName, email: emailField, ...phoneFields });
export type DriverForm = z.infer<typeof driverFormSchema>;
