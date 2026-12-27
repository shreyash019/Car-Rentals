import {
  BookingSchema,
  type Booking,
  type CabBookingState,
  type CheckState,
  type Deposit,
  type DepositState,
  type DocumentRecord,
  type HourlyBookingState,
  type Payment,
  type PaymentState,
  type SelfDriveBookingState,
} from "@car-rentals/contracts";
import { fail } from "./errors";

type Table<S extends string> = Record<S, readonly S[]>;

// Allowed next states. The first one is the normal next step.

export const CAB_TRANSITIONS: Table<CabBookingState> = {
  REQUESTED: ["SEARCHING_DRIVER", "CANCELLED"],
  SEARCHING_DRIVER: ["DRIVER_ASSIGNED", "NO_DRIVER_FOUND", "CANCELLED"],
  DRIVER_ASSIGNED: ["DRIVER_ARRIVED", "SEARCHING_DRIVER", "CANCELLED"],
  DRIVER_ARRIVED: ["IN_PROGRESS", "SEARCHING_DRIVER", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  NO_DRIVER_FOUND: [],
  CANCELLED: [],
};

export const HOURLY_TRANSITIONS: Table<HourlyBookingState> = {
  PENDING_PAYMENT: ["CONFIRMED", "EXPIRED", "CANCELLED"],
  CONFIRMED: ["DRIVER_ASSIGNED", "CANCELLED"],
  DRIVER_ASSIGNED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  EXPIRED: [],
  CANCELLED: [],
};

export const SELF_DRIVE_TRANSITIONS: Table<SelfDriveBookingState> = {
  PENDING_PAYMENT: ["CONFIRMED", "EXPIRED", "CANCELLED"],
  CONFIRMED: ["READY_FOR_PICKUP", "CANCELLED", "NO_SHOW"],
  READY_FOR_PICKUP: ["PICKED_UP", "CANCELLED", "NO_SHOW"],
  PICKED_UP: ["RETURNED", "OVERDUE"],
  OVERDUE: ["RETURNED"],
  RETURNED: ["INSPECTED"],
  INSPECTED: ["COMPLETED"],
  COMPLETED: [],
  EXPIRED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const PAYMENT_TRANSITIONS: Table<PaymentState> = {
  CREATED: ["PROCESSING"],
  PROCESSING: ["SUCCEEDED", "FAILED"],
  SUCCEEDED: ["PARTIALLY_REFUNDED", "REFUNDED"],
  FAILED: [],
  PARTIALLY_REFUNDED: ["REFUNDED"],
  REFUNDED: [],
};

export const DEPOSIT_TRANSITIONS: Table<DepositState> = {
  NOT_PAID: ["HELD"],
  HELD: ["REFUND_PENDING", "FORFEITED"],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
  FORFEITED: [],
};

export const CHECK_TRANSITIONS: Table<CheckState> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["IN_REVIEW"],
  IN_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: ["SUBMITTED"],
};

/** Allowed next booking states. */
export function nextBookingStates(booking: Booking): readonly Booking["state"][] {
  switch (booking.mode) {
    case "CAB":
      return CAB_TRANSITIONS[booking.state];
    case "HOURLY":
      return HOURLY_TRANSITIONS[booking.state];
    case "SELF_DRIVE":
      return SELF_DRIVE_TRANSITIONS[booking.state];
  }
}

function assertAllowed(from: string, to: string, allowed: readonly string[]) {
  if (!allowed.includes(to)) fail("INVALID_STATE", `Can't change ${from} to ${to}`);
}

/** Moves a booking and adds the change to its timeline. */
export function moveBooking(booking: Booking, to: Booking["state"], at: string): Booking {
  assertAllowed(booking.state, to, nextBookingStates(booking));
  return BookingSchema.parse({ ...booking, state: to, timeline: [...booking.timeline, { state: to, at }] });
}

export function movePayment(payment: Payment, to: PaymentState, at: string): Payment {
  assertAllowed(payment.state, to, PAYMENT_TRANSITIONS[payment.state]);
  return { ...payment, state: to, updatedAt: at };
}

export function moveDeposit(deposit: Deposit, to: DepositState, at: string): Deposit {
  assertAllowed(deposit.state, to, DEPOSIT_TRANSITIONS[deposit.state]);
  return { ...deposit, state: to, updatedAt: at };
}

/** For a partner, a driver or a car. */
export function moveCheck<T extends { state: CheckState }>(item: T, to: CheckState): T {
  assertAllowed(item.state, to, CHECK_TRANSITIONS[item.state]);
  return { ...item, state: to };
}

export function moveDocument(document: DocumentRecord, to: CheckState, at: string): DocumentRecord {
  return { ...moveCheck(document, to), updatedAt: at };
}
