"use client";

import { LoadError, PanelSkeleton } from "@/components";
import { CancelBooking } from "@/features/bookings";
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
      const { cancelNote } = state.trip;
      return <TripView {...state} cancel={cancelNote && <CancelBooking bookingId={bookingId} what="trip" note={cancelNote} />} />;
    }
  }
}
