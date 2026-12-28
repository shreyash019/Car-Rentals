"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { TripDemoControls } from "@car-rentals/demo-panel";
import { MapPageSkeleton, MessagePage } from "@/components/map-page";
import { CancelBooking } from "@/features/bookings";
import { ExtendBooking } from "@/features/hourly-booking";
import { MAP_STYLE } from "@/lib/map";
import { useTrip } from "../hooks/use-trip";
import { NothingToFollowView, TripView } from "../views/trip-view";

const TITLE = "Your trip";

export function TripTracker({ bookingId }: { bookingId: string }) {
  const state = useTrip(bookingId);
  switch (state.status) {
    case "LOADING":
      return <MapPageSkeleton title={TITLE} />;
    case "ERROR":
      return (
        <MessagePage title={TITLE}>
          <LoadError title="We couldn't load this trip" {...state} />
        </MessagePage>
      );
    case "NO_DRIVER":
      return (
        <MessagePage title={TITLE}>
          <NothingToFollowView detailsHref={state.detailsHref} />
        </MessagePage>
      );
    case "READY": {
      const { cancelNote, extendOptions } = state.trip;
      return (
        <TripView
          {...state}
          title={TITLE}
          mapStyle={MAP_STYLE}
          demoControls={<TripDemoControls bookingId={bookingId} />}
          extend={extendOptions.length > 0 && <ExtendBooking bookingId={bookingId} options={extendOptions} />}
          cancel={cancelNote && <CancelBooking bookingId={bookingId} what="trip" note={cancelNote} />}
        />
      );
    }
  }
}
