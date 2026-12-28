"use client";

import { CarRecordsView, FactList, LoadError } from "@car-rentals/web-kit/views";
import { ActionBox, ActionLayout, ActionLayoutSkeleton } from "@/components/action-box";
import { ExtendBooking } from "@/features/hourly-booking";
import { useBookingDetails } from "../hooks/use-booking-details";
import { BookingHistoryView, BookingPriceView, BookingStatusView, NextStepAction } from "../views/booking-details-view";
import { CancelBooking } from "./cancel-booking";

export function BookingDetails({ bookingId }: { bookingId: string }) {
  const booking = useBookingDetails(bookingId);
  if (booking.status === "LOADING") return <ActionLayoutSkeleton />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this booking" {...booking} />;
  const { data, nextStep } = booking;
  return (
    <ActionLayout
      box={
        <ActionBox title="Your price" action={nextStep && <NextStepAction {...nextStep} />}>
          <BookingPriceView
            booking={data}
            extend={data.extendOptions.length > 0 && <ExtendBooking bookingId={bookingId} options={data.extendOptions} />}
            cancel={data.cancelNote && <CancelBooking bookingId={bookingId} what="booking" note={data.cancelNote} />}
          />
        </ActionBox>
      }
      more={
        <>
          <CarRecordsView records={data.carRecords} />
          <BookingHistoryView timeline={data.timeline} />
        </>
      }
    >
      <BookingStatusView {...data} facts={<FactList facts={data.facts} />} />
    </ActionLayout>
  );
}
