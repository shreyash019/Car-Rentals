import { z } from "zod";
import { IdSchema, UtcDateTimeSchema } from "./common";
import { CheckStateSchema } from "./states";

export const RoleSchema = z.enum(["CUSTOMER", "PARTNER", "DRIVER", "ADMIN", "CENTRE_STAFF"]);
export type Role = z.infer<typeof RoleSchema>;

const UserBase = { id: IdSchema, name: z.string(), email: z.email(), phone: z.string() };

/** Set while an admin blocks someone. They can still log in, and what is already booked stays. */
const blockedReason = z.string().optional();

export const CustomerSchema = z.object({ ...UserBase, role: z.literal("CUSTOMER"), licenceState: CheckStateSchema, blockedReason });
export type Customer = z.infer<typeof CustomerSchema>;

export const UserSchema = z.discriminatedUnion("role", [
  CustomerSchema,
  z.object({ ...UserBase, role: z.literal("PARTNER"), partnerId: IdSchema }),
  z.object({ ...UserBase, role: z.literal("DRIVER"), driverId: IdSchema }),
  z.object({ ...UserBase, role: z.literal("ADMIN") }),
  z.object({ ...UserBase, role: z.literal("CENTRE_STAFF"), centreId: IdSchema }),
]);
export type User = z.infer<typeof UserSchema>;

export const PartnerSchema = z.object({
  id: IdSchema,
  /** Empty until the business details are filled in. */
  name: z.string(),
  contactName: z.string(),
  email: z.email(),
  phone: z.string(),
  address: z.string(),
  state: CheckStateSchema,
  rejectionReason: z.string().optional(),
  blockedReason,
});
export type Partner = z.infer<typeof PartnerSchema>;

export const DriverSchema = z.object({
  id: IdSchema,
  partnerId: IdSchema,
  name: z.string(),
  email: z.email(),
  phone: z.string(),
  /** 0 = no ratings yet. */
  rating: z.number().min(0).max(5),
  isOnline: z.boolean(),
  state: CheckStateSchema,
  rejectionReason: z.string().optional(),
  blockedReason,
});
export type Driver = z.infer<typeof DriverSchema>;

/** Only the file name is kept. The demo never stores the file itself. */
export const DocumentRecordSchema = z.object({
  id: IdSchema,
  ownerType: z.enum(["CUSTOMER", "PARTNER", "DRIVER", "VEHICLE"]),
  ownerId: IdSchema,
  kind: z.enum(["DRIVING_LICENCE", "BUSINESS_REGISTRATION", "VEHICLE_REGISTRATION", "INSURANCE"]),
  fileName: z.string().min(1),
  state: CheckStateSchema,
  rejectionReason: z.string().optional(),
  updatedAt: UtcDateTimeSchema,
});
export type DocumentRecord = z.infer<typeof DocumentRecordSchema>;

/** A first driving licence, or a new one after a rejection. The demo sends only the file name. */
export const SubmitLicenceSchema = z.object({ fileName: z.string().min(1).max(200) });
export type SubmitLicence = z.infer<typeof SubmitLicenceSchema>;
