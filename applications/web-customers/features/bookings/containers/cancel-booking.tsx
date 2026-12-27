"use client";

import { useCancelBooking } from "../hooks/use-cancel-booking";
import { CancelBookingView } from "../views/cancel-booking-view";

type CancelBookingProps = {
  bookingId: string;
  what: "trip" | "booking";
  /** What happens to the money, e.g. "You get ₹1,480 back." */
  note: string;
};

/** Button that asks first. Show it only when the booking has a cancel note. */
export function CancelBooking({ bookingId, ...props }: CancelBookingProps) {
  return <CancelBookingView {...props} onCancel={useCancelBooking(bookingId, props.what)} />;
}
