"use client";

import type { DriverTripDetailsView } from "@car-rentals/core";
import { useArrive } from "../hooks/use-arrive";
import { useCancelTrip } from "../hooks/use-cancel-trip";
import { useFinishTrip } from "../hooks/use-finish-trip";
import { useStartTrip } from "../hooks/use-start-trip";
import { ArriveView, CancelTripView, FinishCabView, FinishHourlyView, StartTripView } from "../views/trip-step-views";

export const ArriveStep = ({ tripId }: { tripId: string }) => <ArriveView {...useArrive(tripId)} />;

export const StartStep = ({ tripId }: { tripId: string }) => <StartTripView {...useStartTrip(tripId)} />;

export function FinishStep({ trip }: { trip: DriverTripDetailsView }) {
  const finish = useFinishTrip(trip.id);
  return trip.needsKm ? <FinishHourlyView {...finish} /> : <FinishCabView {...finish} customer={trip.customer} />;
}

export const CancelTrip = ({ trip }: { trip: DriverTripDetailsView }) => <CancelTripView note={trip.cancelNote} onCancel={useCancelTrip(trip)} />;
