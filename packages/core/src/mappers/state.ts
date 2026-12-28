import type { BookingState, CheckState, DepositState, PaymentState, RentalMode, VehicleType } from "@car-rentals/contracts";

/** Matches the Badge tones in the UI package. */
export type StateTone = "neutral" | "info" | "success" | "warning" | "danger";
export type StateView = { label: string; tone: StateTone };

export const BOOKING_STATE_VIEWS: Record<BookingState, StateView> = {
  REQUESTED: { label: "Requested", tone: "info" },
  SEARCHING_DRIVER: { label: "Finding a driver", tone: "info" },
  DRIVER_ASSIGNED: { label: "Driver assigned", tone: "info" },
  DRIVER_ARRIVED: { label: "Driver has arrived", tone: "info" },
  IN_PROGRESS: { label: "In progress", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  NO_DRIVER_FOUND: { label: "No driver found", tone: "warning" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  PENDING_PAYMENT: { label: "Waiting for payment", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "success" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  READY_FOR_PICKUP: { label: "Ready for pickup", tone: "info" },
  PICKED_UP: { label: "Picked up", tone: "info" },
  OVERDUE: { label: "Return overdue", tone: "danger" },
  RETURNED: { label: "Returned", tone: "info" },
  INSPECTED: { label: "Inspected", tone: "info" },
  NO_SHOW: { label: "Not picked up", tone: "warning" },
};

export const PAYMENT_STATE_VIEWS: Record<PaymentState, StateView> = {
  CREATED: { label: "Not paid yet", tone: "warning" },
  PROCESSING: { label: "Processing", tone: "info" },
  SUCCEEDED: { label: "Paid", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  PARTIALLY_REFUNDED: { label: "Partly refunded", tone: "neutral" },
  REFUNDED: { label: "Refunded", tone: "neutral" },
};

export const DEPOSIT_STATE_VIEWS: Record<DepositState, StateView> = {
  NOT_PAID: { label: "Not paid yet", tone: "warning" },
  HELD: { label: "Held", tone: "info" },
  REFUND_PENDING: { label: "Refund on its way", tone: "info" },
  REFUNDED: { label: "Refunded", tone: "success" },
  FORFEITED: { label: "Used for charges", tone: "warning" },
};

export const CHECK_STATE_VIEWS: Record<CheckState, StateView> = {
  DRAFT: { label: "Not sent yet", tone: "neutral" },
  SUBMITTED: { label: "Sent", tone: "info" },
  IN_REVIEW: { label: "Being checked", tone: "info" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Not approved", tone: "danger" },
};

/** Shown instead of the check state while an admin blocks someone. */
export const BLOCKED_VIEW: StateView = { label: "Blocked", tone: "danger" };

export const MODE_LABELS: Record<RentalMode, string> = {
  CAB: "Cab",
  HOURLY: "Hourly with driver",
  SELF_DRIVE: "Self-drive",
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  HATCHBACK: "Hatchback",
  SEDAN: "Sedan",
  SUV: "SUV",
  PREMIUM: "Premium",
};

/** Seats for passengers in a cab, without the driver. Quotes don't say it yet. An SUV may have 5 or 7 seats in all. */
export const CAB_SEATS: Record<VehicleType, string> = {
  HATCHBACK: "4",
  SEDAN: "4",
  SUV: "4 to 6",
  PREMIUM: "4",
};
