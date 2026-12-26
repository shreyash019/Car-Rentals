"use client";

import { useRateTrip } from "../hooks/use-rate-trip";
import { RateTripView } from "../views/rate-trip-view";

export function RateTrip({ bookingId, driverName }: { bookingId: string; driverName: string }) {
  return <RateTripView {...useRateTrip(bookingId)} driverName={driverName} />;
}
