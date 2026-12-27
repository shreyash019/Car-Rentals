import { z } from "zod";
import { IdSchema, PaiseSchema, PlaceSchema, PointSchema, TimeRangeSchema, UtcDateTimeSchema } from "./common";
import { CentreSchema, VehicleSchema, VehicleTypeSchema } from "./fleet";
import { DriverSchema } from "./people";
import { PriceSchema, ReturnFeesSchema } from "./pricing";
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
    /** Written by the admin or the centre staff who cancelled the booking. The customer sees it. */
    cancelNote: z.string().optional(),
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

/** Worked out when an hourly trip ends, at the rates of the booking. */
export const FinalBillSchema = z
  .object({
    /** Real time. The price has the time that is charged: rounded up to the next 30 minutes. */
    usedMinutes: z.int().positive(),
    usedKm: z.int().positive(),
    price: PriceSchema,
    /** Paid before the trip. */
    paidPaise: PaiseSchema,
    /** Price minus what was paid. Above zero: the customer pays it. Below zero: it goes back by itself. */
    differencePaise: z.int(),
  })
  .refine((bill) => bill.price.totalPaise - bill.paidPaise === bill.differencePaise, {
    message: "The difference must be the price minus what was paid",
    path: ["differencePaise"],
  });
export type FinalBill = z.infer<typeof FinalBillSchema>;

/** For hourly, `price` is the estimate. It grows when the booking is extended. */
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
  finalBill: FinalBillSchema.optional(),
  /** Latest attempt to pay the difference after the trip. */
  extraPaymentId: IdSchema.optional(),
  /** REQUESTED: the customer or an admin cancelled, see `cancelNote`. NO_DRIVER: nobody was free before the start, or the driver cancelled and nobody else was free. */
  cancelReason: z.enum(["REQUESTED", "NO_DRIVER"]).optional(),
});
export type HourlyBooking = z.infer<typeof HourlyBookingSchema>;

/** Eighths of a full tank, or of a full battery. */
export const FuelEighthsSchema = z.int().min(0).max(8);

/** How a self-drive car looked when it changed hands. Written down by centre staff. */
export const CarRecordSchema = z.object({
  at: UtcDateTimeSchema,
  /** What the car shows. */
  km: z.int().nonnegative(),
  fuelEighths: FuelEighthsSchema,
  /** Names of the files. */
  photos: z.array(z.string()),
  note: z.string().optional(),
});
export type CarRecord = z.infer<typeof CarRecordSchema>;

export const SelfDriveBookingSchema = z.object({
  ...bookingShape(SelfDriveBookingStateSchema),
  mode: z.literal("SELF_DRIVE"),
  centreId: IdSchema,
  vehicleId: IdSchema,
  depositId: IdSchema,
  holdExpiresAt: UtcDateTimeSchema,
  /** As agreed when booking. Later changes of the rates don't count. */
  returnFees: ReturnFeesSchema,
  /** When the customer got the car. */
  handover: CarRecordSchema.optional(),
  /** When the car came back. */
  returned: CarRecordSchema.optional(),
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

export const ExtraChargeReasonSchema = z.enum(["LATE_RETURN", "DAMAGE", "MISSING_FUEL"]);
export type ExtraChargeReason = z.infer<typeof ExtraChargeReasonSchema>;

export const ExtraChargeSchema = z.object({
  reason: ExtraChargeReasonSchema,
  amountPaise: PaiseSchema,
  /** Late days or missing eighths. The amount can be lower than quantity times price, because it never goes above the deposit. */
  quantity: z.int().positive().optional(),
  unitPricePaise: PaiseSchema.optional(),
  /** What is damaged. The customer sees it. */
  note: z.string().optional(),
});
export type ExtraCharge = z.infer<typeof ExtraChargeSchema>;

export const DepositSchema = z
  .object({
    id: IdSchema,
    bookingId: IdSchema,
    state: DepositStateSchema,
    amountPaise: PaiseSchema,
    /** Agreed deduction, known before payment. */
    deductionPaise: PaiseSchema,
    /** Found at the inspection. */
    extraCharges: z.array(ExtraChargeSchema),
    /** Sum of the extra charges. */
    extraChargesPaise: PaiseSchema,
    refundedPaise: PaiseSchema,
    updatedAt: UtcDateTimeSchema,
  })
  .refine((d) => d.extraCharges.reduce((sum, c) => sum + c.amountPaise, 0) === d.extraChargesPaise, {
    message: "The sum must match the extra charges",
    path: ["extraChargesPaise"],
  })
  .refine((d) => d.deductionPaise + d.extraChargesPaise <= d.amountPaise, {
    message: "Nobody pays more than the deposit",
    path: ["extraChargesPaise"],
  });
export type Deposit = z.infer<typeof DepositSchema>;

/** Books a quote that hasn't expired. The price and trip details come from the quote. */
export const CreateBookingSchema = z.object({ quoteId: IdSchema });
export type CreateBooking = z.infer<typeof CreateBookingSchema>;

/** Keeps the car and driver longer. It names the new end, so sending it twice never adds time twice. */
export const ExtendBookingSchema = z.object({ end: UtcDateTimeSchema });
export type ExtendBooking = z.infer<typeof ExtendBookingSchema>;

/** What an extension would cost. Nothing has changed yet. */
export const ExtensionSchema = z.object({
  bookingId: IdSchema,
  end: UtcDateTimeSchema,
  /** New estimate for the whole booking. */
  price: PriceSchema,
  /** How much the estimate grows. It is paid with the final bill. */
  extraPaise: PaiseSchema,
});
export type Extension = z.infer<typeof ExtensionSchema>;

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
  /** The route is a straight line, because the roads aren't known. */
  isApproximate: z.boolean(),
  /** Minutes until the car reaches the end of its route. 0 when it is waiting, or drives without a fixed end. */
  etaMinutes: z.int().nonnegative(),
  updatedAt: UtcDateTimeSchema,
});
export type TripLocation = z.infer<typeof TripLocationSchema>;

/** One report of the car during a trip. New ones arrive every few seconds. */
export const DriverPositionSchema = z.object({
  bookingId: IdSchema,
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  /** Direction of travel in degrees: 0 is north, 90 is east. */
  heading: z.number().min(0).lt(360),
  /** When the car was there, not when the report was sent. */
  recordedAt: UtcDateTimeSchema,
  /** Goes up with every report of a booking, also after a new connection. An old or repeated report can be ignored. */
  sequence: z.int().nonnegative(),
  /** Road left to the pickup place, or to the drop during the trip. */
  remainingMetres: z.int().nonnegative(),
  /** Same meaning as in `TripLocation`. */
  etaMinutes: z.int().nonnegative(),
});
export type DriverPosition = z.infer<typeof DriverPositionSchema>;

/** One booking with everything a details page needs. */
export const BookingDetailsSchema = z.object({
  booking: BookingSchema,
  driver: DriverSummarySchema.optional(),
  vehicle: VehicleSummarySchema.optional(),
  rating: TripRatingSchema.optional(),
  payment: PaymentSchema.optional(),
  /** For the difference after an hourly trip. */
  extraPayment: PaymentSchema.optional(),
  deposit: DepositSchema.optional(),
  /** Where a self-drive car is collected and returned. */
  centre: CentreSchema.optional(),
});
export type BookingDetails = z.infer<typeof BookingDetailsSchema>;
