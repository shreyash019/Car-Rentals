import type { BookingDetails, BookingState } from "@car-rentals/contracts";
import { formatPaise } from "./money";

/** Everything before the trip or rental starts. */
const CANCELLABLE: ReadonlySet<BookingState> = new Set([
  "REQUESTED",
  "SEARCHING_DRIVER",
  "DRIVER_ASSIGNED",
  "DRIVER_ARRIVED",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "READY_FOR_PICKUP",
]);

/** What the customer gets back. undefined when the booking can't be cancelled now. */
export function toRefundPaise({ booking, payment }: Pick<BookingDetails, "booking" | "payment">): number | undefined {
  if (!CANCELLABLE.has(booking.state) || payment?.state === "PROCESSING") return undefined;
  return payment?.state === "SUCCEEDED" ? payment.amountPaise : 0;
}

/**
 * What cancelling means for the customer's money. Missing when the booking can't be cancelled now.
 * For showing the right screen. The backend decides whether it is really allowed.
 */
export function toCancelNote(details: Pick<BookingDetails, "booking" | "payment">): string | undefined {
  const refund = toRefundPaise(details);
  if (refund === undefined) return undefined;
  return refund > 0 ? `You get ${formatPaise(refund)} back.` : "You haven't paid anything yet.";
}
