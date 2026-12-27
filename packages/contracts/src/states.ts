import { z } from "zod";

// Names match section 5 of the requirements exactly.

export const RentalModeSchema = z.enum(["CAB", "HOURLY", "SELF_DRIVE"]);
export type RentalMode = z.infer<typeof RentalModeSchema>;

export const CabBookingStateSchema = z.enum([
  "REQUESTED",
  "SEARCHING_DRIVER",
  "DRIVER_ASSIGNED",
  "DRIVER_ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "NO_DRIVER_FOUND",
  "CANCELLED",
]);
export type CabBookingState = z.infer<typeof CabBookingStateSchema>;

export const HourlyBookingStateSchema = z.enum([
  "PENDING_PAYMENT",
  "CONFIRMED",
  "DRIVER_ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "EXPIRED",
  "CANCELLED",
]);
export type HourlyBookingState = z.infer<typeof HourlyBookingStateSchema>;

export const SelfDriveBookingStateSchema = z.enum([
  "PENDING_PAYMENT",
  "CONFIRMED",
  "READY_FOR_PICKUP",
  "PICKED_UP",
  "OVERDUE",
  "RETURNED",
  "INSPECTED",
  "COMPLETED",
  "EXPIRED",
  "CANCELLED",
  "NO_SHOW",
]);
export type SelfDriveBookingState = z.infer<typeof SelfDriveBookingStateSchema>;

export type BookingState = CabBookingState | HourlyBookingState | SelfDriveBookingState;

export const PaymentStateSchema = z.enum([
  "CREATED",
  "PROCESSING",
  "SUCCEEDED",
  "FAILED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
]);
export type PaymentState = z.infer<typeof PaymentStateSchema>;

export const DepositStateSchema = z.enum(["NOT_PAID", "HELD", "REFUND_PENDING", "REFUNDED", "FORFEITED"]);
export type DepositState = z.infer<typeof DepositStateSchema>;

/** Partner, vehicle, driver and document checks. */
export const CheckStateSchema = z.enum(["DRAFT", "SUBMITTED", "IN_REVIEW", "APPROVED", "REJECTED"]);
export type CheckState = z.infer<typeof CheckStateSchema>;
