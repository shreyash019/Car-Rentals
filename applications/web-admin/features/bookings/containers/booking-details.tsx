"use client";

import { CarRecordsView, FactList, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { ReasonAction } from "@/features/reason";
import { useBooking } from "../hooks/use-booking";
import { BookingDetailsView } from "../views/booking-details-view";

export function BookingDetails({ bookingId }: { bookingId: string }) {
  const booking = useBooking(bookingId);
  if (booking.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this booking" {...booking} />;
  const { facts, carRecords, refundNote } = booking.data;
  return (
    <BookingDetailsView
      booking={booking.data}
      facts={<FactList facts={facts} />}
      carRecords={<CarRecordsView records={carRecords} />}
      cancel={
        refundNote && (
          <ReasonAction openLabel="Cancel this booking" submitLabel="Cancel the booking" note={`The customer reads this. ${refundNote}`} doneMessage="The booking is cancelled" onSave={booking.onCancel} />
        )
      }
    />
  );
}
