import { z } from "zod";

// What centre staff type when a car changes hands. The backend checks everything again.

const HIGHEST_KM = 2_000_000;
const WHOLE_KM = /^\d+$/;

const km = z
  .string()
  .trim()
  .regex(WHOLE_KM, "Enter the km that the car shows, in whole km")
  .refine((value) => !(Number(value) > HIGHEST_KM), "This is too high. Check it again");
const PHOTOS = "Add 1 to 10 photos of up to 5 MB each";
const note = z.string().trim().max(300, "Use 300 characters or fewer");

/** Without km from the handover, this is the handover. Then the licence has to be checked too. */
export const toCarRecordFormSchema = (handoverKm?: number) =>
  z.object({
    km: km.refine(
      (value) => handoverKm === undefined || !WHOLE_KM.test(value) || Number(value) >= handoverKm,
      `This is lower than at the handover (${handoverKm} km)`,
    ),
    /** Eighths of a tank, as text. */
    fuel: z.string().regex(/^[0-8]$/, "Choose how full it is"),
    /** Names of the files. */
    photos: z.array(z.string()).min(1, PHOTOS).max(10, PHOTOS),
    note,
    licenceSeen: z.boolean().refine((seen) => seen || handoverKm !== undefined, "Check the original licence first"),
  });
export type CarRecordForm = z.infer<ReturnType<typeof toCarRecordFormSchema>>;

const AMOUNT = /^\d+(\.\d{1,2})?$/;

export const inspectionFormSchema = z
  .object({ damage: z.enum(["", "NO", "YES"]), amount: z.string().trim(), description: z.string().trim() })
  .superRefine(({ damage, amount, description }, ctx) => {
    const problem = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (damage === "") problem("damage", "Choose if there is new damage");
    if (damage !== "YES") return;
    if (!AMOUNT.test(amount) || Number(amount) < 1 || Number(amount) > 1_000_000) problem("amount", "Enter an amount from ₹1 to ₹10,00,000");
    if (description.length < 10 || description.length > 300) problem("description", "Describe the damage in 10 to 300 characters");
  });
export type InspectionForm = z.infer<typeof inspectionFormSchema>;
