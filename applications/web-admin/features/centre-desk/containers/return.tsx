"use client";

import type { DeskBookingView } from "@car-rentals/core";
import { IS_DEMO } from "@car-rentals/demo-panel";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useDeskBooking } from "../hooks/use-desk-booking";
import { useInspection } from "../hooks/use-inspection";
import { useRecordForm } from "../hooks/use-record-form";
import { DeskBookingFrameView } from "../views/desk-booking-view";
import { InspectionFormView, InspectionResultView } from "../views/inspection-views";
import { RecordFormView } from "../views/record-form-view";
import { ReturnView } from "../views/return-view";

export function Return({ bookingId }: { bookingId: string }) {
  const { booking, links } = useDeskBooking(bookingId);
  if (booking.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this booking" {...booking} />;
  return (
    <DeskBookingFrameView booking={booking.data} deskHref={links.desk}>
      <ReturnView booking={booking.data} links={links} form={<TakeBackForm booking={booking.data} />} inspection={<Inspection bookingId={bookingId} />} />
    </DeskBookingFrameView>
  );
}

function TakeBackForm({ booking }: { booking: DeskBookingView }) {
  const form = useRecordForm({ bookingId: booking.id, moment: "return", handoverKm: booking.handoverKm });
  return <RecordFormView {...form} label="Return" submitLabel="Take the car back" isDemo={IS_DEMO} />;
}

function Inspection({ bookingId }: { bookingId: string }) {
  const { form, result } = useInspection(bookingId);
  return result ? <InspectionResultView {...result} /> : <InspectionFormView {...form} />;
}
