"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useDriverTrip } from "../hooks/use-driver-trip";
import { DriverTripView } from "../views/driver-trip-view";
import { ArriveStep, CancelTrip, FinishStep, StartStep } from "./trip-steps";

export function DriverTrip({ tripId }: { tripId: string }) {
  const state = useDriverTrip(tripId);
  if (state.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load this trip" {...state} />;
  const { trip } = state;
  return (
    <DriverTripView
      {...state}
      step={
        <>
          {trip.step === "ARRIVE" && <ArriveStep tripId={tripId} />}
          {trip.step === "START" && <StartStep tripId={tripId} />}
          {trip.step === "FINISH" && <FinishStep trip={trip} />}
        </>
      }
      cancel={trip.canCancel && <CancelTrip trip={trip} />}
    />
  );
}
