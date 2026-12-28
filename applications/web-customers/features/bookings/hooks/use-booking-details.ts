import type { BookingDetailsView } from "@car-rentals/core";
import { useBooking } from "./use-booking";

export type NextStep = { href: string; label: string };

/** Undefined when there is nothing to do now. */
function toNextStep({ id, canFollow, checkout, toPay }: BookingDetailsView): NextStep | undefined {
  if (canFollow) return { href: `/bookings/${id}/track`, label: "Follow your trip" };
  if (checkout === "READY" || checkout === "FAILED") return { href: `/checkout/${id}`, label: `Pay ${toPay}` };
  return undefined;
}

/** A booking, and the one thing the customer can do next. */
export function useBookingDetails(bookingId: string) {
  const booking = useBooking(bookingId);
  return booking.status === "READY" ? { ...booking, nextStep: toNextStep(booking.data) } : booking;
}
