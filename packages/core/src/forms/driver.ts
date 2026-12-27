import { StartTripSchema } from "@car-rentals/contracts";
import { z } from "zod";

// What drivers type. The backend checks everything again.

export const startCodeFormSchema = z.object({ code: z.string().refine((code) => StartTripSchema.shape.startCode.safeParse(code).success, "Enter the 4-digit code") });
export type StartCodeForm = z.infer<typeof startCodeFormSchema>;

const LONGEST_TRIP_KM = 20_000;

export const finishFormSchema = z.object({
  km: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter the distance in whole km")
    .refine((km) => Number(km) >= 1 && Number(km) <= LONGEST_TRIP_KM, "Enter a distance from 1 to 20,000 km"),
});
export type FinishForm = z.infer<typeof finishFormSchema>;
