import { z } from "zod";
import { ReasonSchema } from "./admin";
import { CarRecordSchema, DepositSchema, FuelEighthsSchema, SelfDriveBookingSchema } from "./booking";
import { UtcDateTimeSchema } from "./common";
import { VehicleSchema } from "./fleet";
import { CustomerSchema, DocumentRecordSchema } from "./people";

// What centre staff see and do. Only for self-drive bookings of their own centre.

export const DeskBookingSchema = z.object({
  booking: SelfDriveBookingSchema,
  customer: CustomerSchema.pick({ id: true, name: true, phone: true }),
  vehicle: VehicleSchema.pick({ name: true, plate: true, fuel: true }),
  /** The car can't be handed over before this time. */
  handoverFrom: UtcDateTimeSchema,
  /** False while another customer still has the car. */
  isCarHere: z.boolean(),
});
export type DeskBooking = z.infer<typeof DeskBookingSchema>;

export const DeskBookingDetailsSchema = z.object({
  ...DeskBookingSchema.shape,
  deposit: DepositSchema,
  /** Driving licence of the customer, as an admin has checked it. */
  licence: DocumentRecordSchema.optional(),
});
export type DeskBookingDetails = z.infer<typeof DeskBookingDetailsSchema>;

const carRecord = {
  /** What the car shows now. */
  km: CarRecordSchema.shape.km.max(2_000_000),
  fuelEighths: FuelEighthsSchema,
  /** Names of the files. */
  photos: z.array(z.string().min(1).max(200)).min(1).max(10),
  note: z.string().trim().min(1).max(300).optional(),
};

export const HandOverSchema = z.object({
  ...carRecord,
  /** Staff have seen the original licence, and it belongs to the customer. */
  licenceSeen: z.literal(true),
});
export type HandOver = z.infer<typeof HandOverSchema>;

/** The km can't be lower than at the handover. */
export const TakeBackSchema = z.object(carRecord);
export type TakeBack = z.infer<typeof TakeBackSchema>;

/** The customer sees the reason and gets everything back. */
export const RefuseHandoverSchema = z.object({ reason: ReasonSchema });
export type RefuseHandover = z.infer<typeof RefuseHandoverSchema>;

/** Staff only decide about damage. The backend works out what a late return and missing fuel cost. */
export const InspectCarSchema = z.object({
  damage: z.object({ amountPaise: z.int().min(1_00).max(10_00_000_00), note: ReasonSchema }).nullable(),
});
export type InspectCar = z.infer<typeof InspectCarSchema>;
