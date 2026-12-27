import type { BookingDetails, BookingState, Payment } from "@car-rentals/contracts";

/**
 * NOT_YET: a cab trip that isn't finished. READY: can be paid. FAILED: can be tried again.
 * PROCESSING: sent, and the result isn't known. EXPIRED: not paid in time, or the car was taken.
 * CLOSED: cancelled, nothing to pay.
 */
export type CheckoutStatus = "NOT_YET" | "READY" | "FAILED" | "PROCESSING" | "PAID" | "EXPIRED" | "CLOSED";

/** A cab is paid after the trip, the other modes before it. DIFFERENCE: what is left after an hourly trip. */
export type PaymentStage = "BEFORE_TRIP" | "AFTER_TRIP" | "DIFFERENCE";

type Details = Pick<BookingDetails, "booking" | "payment" | "extraPayment">;
type Charge = {
  stage: PaymentStage;
  amountPaise: number;
  /** Latest attempt. */
  payment?: Payment;
};

/** What the customer pays now, or paid last. */
export function toCharge({ booking, payment, extraPayment }: Details): Charge {
  if (booking.mode === "HOURLY" && booking.finalBill && booking.finalBill.differencePaise > 0) {
    return { stage: "DIFFERENCE", amountPaise: booking.finalBill.differencePaise, payment: extraPayment };
  }
  return { stage: booking.mode === "CAB" ? "AFTER_TRIP" : "BEFORE_TRIP", amountPaise: booking.price.totalPaise, payment };
}

/** Cab states in which the trip is still going on. */
const OPEN_CAB_STATES: ReadonlySet<BookingState> = new Set([
  "REQUESTED",
  "SEARCHING_DRIVER",
  "DRIVER_ASSIGNED",
  "DRIVER_ARRIVED",
  "IN_PROGRESS",
]);
export const isOpenCabState = (state: BookingState) => OPEN_CAB_STATES.has(state);

/** For showing the right screen. The backend decides whether a payment is really allowed. */
export function toCheckoutStatus(details: Details): CheckoutStatus {
  const { booking } = details;
  const { stage, payment } = toCharge(details);
  if (payment && payment.state !== "FAILED") {
    return payment.state === "CREATED" || payment.state === "PROCESSING" ? "PROCESSING" : "PAID";
  }
  const isPayable = booking.state === (stage === "BEFORE_TRIP" ? "PENDING_PAYMENT" : "COMPLETED");
  if (isPayable) return payment ? "FAILED" : "READY";
  if (booking.state === "EXPIRED") return "EXPIRED";
  return booking.mode === "CAB" && isOpenCabState(booking.state) ? "NOT_YET" : "CLOSED";
}
