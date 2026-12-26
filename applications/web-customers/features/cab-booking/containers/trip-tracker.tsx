"use client";

import { LoadError, PanelSkeleton } from "@/components";
import { useTrip } from "../hooks/use-trip";
import { NotACabView, TripView } from "../views/trip-view";

export function TripTracker({ bookingId }: { bookingId: string }) {
  const state = useTrip(bookingId);
  switch (state.status) {
    case "LOADING":
      return <PanelSkeleton panels={2} />;
    case "ERROR":
      return <LoadError title="We couldn't load this trip" {...state} />;
    case "NOT_A_CAB":
      return <NotACabView detailsHref={state.detailsHref} />;
    case "READY":
      return <TripView {...state} />;
  }
}
