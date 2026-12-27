import { z } from "zod";
import { IdSchema, PaiseSchema, PlaceSchema, PointSchema, TimeRangeSchema, UtcDateTimeSchema } from "./common";
import { VehicleSchema, VehicleTypeSchema } from "./fleet";
import { DriverSchema } from "./people";
import { PriceSchema } from "./pricing";
import {
  CabBookingStateSchema,
  DepositStateSchema,
  HourlyBookingStateSchema,
  PaymentStateSchema,
  RentalModeSchema,
  SelfDriveBookingStateSchema,
} from "./states";

function bookingShape<S extends z.ZodType>(state: S) {
  return {
    id: IdSchema,
    customerId: IdSchema,
    state,
    price: PriceSchema,
    /** When the car is in use. For a cab, this is an estimate. */
    range: TimeRangeSchema,
    /** Every state so far, oldest first. The last one is the current state. */
    timeline: z.array(z.object({ state, at: UtcDateTimeSchema })).min(1),
    /** Latest payment attempt. */
    paymentId: IdSchema.optional(),
    createdAt: UtcDateTimeSchema,
  };
}

/** Given to the driver by the customer to start the trip. */
const StartCodeSchema = z.string().regex(/^\d{4}$/);

export const CabBookingSchema = z.object({
  ...bookingShape(CabBookingStateSchema),
  mode: z.literal("CAB"),
  pickup: PlaceSchema,
  drop: PlaceSchema,
  distanceKm: z.number().positive(),
  vehicleType: VehicleTypeSchema,
  vehicleId: IdSchema.optional(),
  driverId: IdSchema.optional(),
  startCode: StartCodeSchema.optional(),
});
export type CabBooking = z.infer<typeof CabBookingSchema>;

export const HourlyBookingSchema = z.object({
  ...bookingShape(HourlyBookingStateSchema),
  mode: z.literal("HOURLY"),
  pickup: PlaceSchema,
  expectedKm: z.int().positive(),
  vehicleType: VehicleTypeSchema,
  vehicleId: IdSchema,
  driverId: IdSchema.optional(),
  startCode: StartCodeSchema.optional(),
  /** The car is kept until this time while payment is open. */
  holdExpiresAt: UtcDateTimeSchema,
});
export type HourlyBooking = z.infer<typeof HourlyBookingSchema>;

export const SelfDriveBookingSchema = z.object({
  ...bookingShape(SelfDriveBookingStateSchema),
  mode: z.literal("SELF_DRIVE"),
  centreId: IdSchema,
  vehicleId: IdSchema,
  depositId: IdSchema,
  holdExpiresAt: UtcDateTimeSchema,
});
export type SelfDriveBooking = z.infer<typeof SelfDriveBookingSchema>;

export const BookingSchema = z.discriminatedUnion("mode", [
  CabBookingSchema,
  HourlyBookingSchema,
  SelfDriveBookingSchema,
]);
export type Booking = z.infer<typeof BookingSchema>;

export const PaymentSchema = z.object({
  id: IdSchema,
  bookingId: IdSchema,
  state: PaymentStateSchema,
  amountPaise: PaiseSchema,
  refundedPaise: PaiseSchema,
  createdAt: UtcDateTimeSchema,
  updatedAt: UtcDateTimeSchema,
});
export type Payment = z.infer<typeof PaymentSchema>;

export const DepositSchema = z.object({
  id: IdSchema,
  bookingId: IdSchema,
  state: DepositStateSchema,
  amountPaise: PaiseSchema,
  /** Agreed deduction, known before payment. */
  deductionPaise: PaiseSchema,
  /** Late return, damage or missing fuel. */
  extraChargesPaise: PaiseSchema,
  refundedPaise: PaiseSchema,
  updatedAt: UtcDateTimeSchema,
});
export type Deposit = z.infer<typeof DepositSchema>;

/** Books a quote that hasn't expired. The price and trip details come from the quote. */
export const CreateBookingSchema = z.object({ quoteId: IdSchema });
export type CreateBooking = z.infer<typeof CreateBookingSchema>;

export const BookingListQuerySchema = z.object({ mode: RentalModeSchema.optional() });
export type BookingListQuery = z.infer<typeof BookingListQuerySchema>;

/** What a customer may know about the driver and the car. */
export const DriverSummarySchema = DriverSchema.pick({ name: true, phone: true, rating: true });
export type DriverSummary = z.infer<typeof DriverSummarySchema>;
export const VehicleSummarySchema = VehicleSchema.pick({ name: true, plate: true });
export type VehicleSummary = z.infer<typeof VehicleSummarySchema>;

/** Given once, after a trip with a driver. */
export const RateTripSchema = z.object({ stars: z.int().min(1).max(5), comment: z.string().max(500).optional() });
export type RateTrip = z.infer<typeof RateTripSchema>;
export const TripRatingSchema = z.object({ ...RateTripSchema.shape, bookingId: IdSchema, createdAt: UtcDateTimeSchema });
export type TripRating = z.infer<typeof TripRatingSchema>;

/** Where the car of an active trip is. */
export const TripLocationSchema = z.object({
  position: PointSchema,
  /** The way the car is taking, start to end. */
  route: z.array(PointSchema).min(2),
  /** Minutes until the car reaches the end of its route. 0 when it is waiting, or drives without a fixed end. */
  etaMinutes: z.int().nonnegative(),
  updatedAt: UtcDateTimeSchema,
});
export type TripLocation = z.infer<typeof TripLocationSchema>;

/** One booking with everything a details page needs. */
export const BookingDetailsSchema = z.object({
  booking: BookingSchema,
  driver: DriverSummarySchema.optional(),
  vehicle: VehicleSummarySchema.optional(),
  rating: TripRatingSchema.optional(),
  payment: PaymentSchema.optional(),
  deposit: DepositSchema.optional(),
});
export type BookingDetails = z.infer<typeof BookingDetailsSchema>;
