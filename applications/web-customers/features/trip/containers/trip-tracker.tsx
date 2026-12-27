"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { TripDemoControls } from "@car-rentals/demo-panel";
import { CancelBooking } from "@/features/bookings";
import { ExtendBooking } from "@/features/hourly-booking";
import { MAP_STYLE_URL } from "@/lib/map";
import { useTrip } from "../hooks/use-trip";
import { NothingToFollowView, TripView } from "../views/trip-view";

export function TripTracker({ bookingId }: { bookingId: string }) {
  const state = useTrip(bookingId);
  switch (state.status) {
    case "LOADING":
      return <PanelSkeleton panels={2} />;
    case "ERROR":
      return <LoadError title="We couldn't load this trip" {...state} />;
    case "NO_DRIVER":
      return <NothingToFollowView detailsHref={state.detailsHref} />;
    case "READY": {
      const { cancelNote, extendOptions } = state.trip;
      return (
        <TripView
          {...state}
          mapStyleUrl={MAP_STYLE_URL}
          demoControls={<TripDemoControls bookingId={bookingId} />}
          extend={extendOptions.length > 0 && <ExtendBooking bookingId={bookingId} options={extendOptions} />}
          cancel={cancelNote && <CancelBooking bookingId={bookingId} what="trip" note={cancelNote} />}
        />
      );
    }
  }
}
