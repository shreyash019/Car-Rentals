import type { BookingDetails, BookingState } from "@car-rentals/contracts";

/**
 * NOT_YET: a cab trip that isn't finished. READY: can be paid. FAILED: can be tried again.
 * PROCESSING: sent, and the result isn't known. EXPIRED: not paid in time, or the car was taken.
 * CLOSED: cancelled, nothing to pay.
 */
export type CheckoutStatus = "NOT_YET" | "READY" | "FAILED" | "PROCESSING" | "PAID" | "EXPIRED" | "CLOSED";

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
export function toCheckoutStatus({ booking, payment }: Pick<BookingDetails, "booking" | "payment">): CheckoutStatus {
  if (payment && payment.state !== "FAILED") {
    return payment.state === "CREATED" || payment.state === "PROCESSING" ? "PROCESSING" : "PAID";
  }
  // A cab is paid after the trip, the other modes before it.
  const isPayable = booking.state === (booking.mode === "CAB" ? "COMPLETED" : "PENDING_PAYMENT");
  if (isPayable) return payment ? "FAILED" : "READY";
  if (booking.state === "EXPIRED") return "EXPIRED";
  return booking.mode === "CAB" && isOpenCabState(booking.state) ? "NOT_YET" : "CLOSED";
}
