"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useBooking } from "../hooks/use-booking";
import { BookingDetailsView } from "../views/booking-details-view";

export function BookingDetails({ bookingId }: { bookingId: string }) {
  const booking = useBooking(bookingId);
  if (booking.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this booking" {...booking} />;
  return <BookingDetailsView booking={booking.data} />;
}
