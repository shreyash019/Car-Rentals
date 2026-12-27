"use client";

import type { ExtendOption } from "@car-rentals/core";
import { useExtendBooking } from "../hooks/use-extend-booking";
import { ExtendBookingView } from "../views/extend-booking-view";

/** Button that opens the choice. Show it only when the booking has extend options. */
export function ExtendBooking({ bookingId, options }: { bookingId: string; options: ExtendOption[] }) {
  return <ExtendBookingView {...useExtendBooking(bookingId, options)} />;
}
