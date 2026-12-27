"use client";

import { FactList, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { ExtendBooking } from "@/features/hourly-booking";
import { useBooking } from "../hooks/use-booking";
import { BookingDetailsView } from "../views/booking-details-view";
import { CancelBooking } from "./cancel-booking";

export function BookingDetails({ bookingId }: { bookingId: string }) {
  const booking = useBooking(bookingId);
  if (booking.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this booking" {...booking} />;
  const { facts, cancelNote, extendOptions } = booking.data;
  return (
    <BookingDetailsView
      booking={booking.data}
      facts={<FactList facts={facts} />}
      extend={extendOptions.length > 0 && <ExtendBooking bookingId={bookingId} options={extendOptions} />}
      cancel={cancelNote && <CancelBooking bookingId={bookingId} what="booking" note={cancelNote} />}
    />
  );
}
