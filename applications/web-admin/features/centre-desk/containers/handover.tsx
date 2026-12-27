"use client";

import type { DeskBookingView } from "@car-rentals/core";
import { IS_DEMO } from "@car-rentals/demo-panel";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { ReasonAction } from "@/features/reason";
import { useDeskBooking } from "../hooks/use-desk-booking";
import { useRecordForm } from "../hooks/use-record-form";
import { DeskBookingFrameView } from "../views/desk-booking-view";
import { HandoverView } from "../views/handover-view";
import { RecordFormView } from "../views/record-form-view";

export function Handover({ bookingId }: { bookingId: string }) {
  const { booking, links, ready, onRefuse } = useDeskBooking(bookingId);
  if (booking.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this booking" {...booking} />;
  const { refundNote } = booking.data;
  return (
    <DeskBookingFrameView booking={booking.data} deskHref={links.desk}>
      <HandoverView
        booking={booking.data}
        links={links}
        ready={ready}
        form={<HandoverForm booking={booking.data} />}
        refuse={
          refundNote && (
            <ReasonAction openLabel="Refuse the handover" submitLabel="Refuse and cancel the booking" note={`The customer reads this. ${refundNote}`} doneMessage="The booking is cancelled" onSave={onRefuse} />
          )
        }
      />
    </DeskBookingFrameView>
  );
}

function HandoverForm({ booking }: { booking: DeskBookingView }) {
  const form = useRecordForm({ bookingId: booking.id, moment: "handover" });
  return <RecordFormView {...form} label="Handover" submitLabel="Hand over the car" licenceFile={booking.licence.file} isDemo={IS_DEMO} />;
}
