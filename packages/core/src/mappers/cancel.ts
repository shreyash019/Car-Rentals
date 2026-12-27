import type { BookingDetails, BookingState } from "@car-rentals/contracts";
import { formatRupees, paiseToRupees } from "./money";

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

/**
 * What cancelling means for the customer's money. Missing when the booking can't be cancelled now.
 * For showing the right screen. The backend decides whether it is really allowed.
 */
export function toCancelNote({ booking, payment }: Pick<BookingDetails, "booking" | "payment">): string | undefined {
  if (!CANCELLABLE.has(booking.state) || payment?.state === "PROCESSING") return undefined;
  if (payment?.state !== "SUCCEEDED") return "You haven't paid anything yet.";
  return `You get ${formatRupees(paiseToRupees(payment.amountPaise))} back.`;
}
