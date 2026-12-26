"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth";
import { services } from "@/lib/services";

/** Link to the trip a customer still has to follow or pay for. */
export function useCurrentTrip() {
  const { user } = useSession();
  const { data: trip } = useQuery({
    queryKey: ["current-trip", user?.id],
    queryFn: () => services.cab.getCurrentTrip(),
    enabled: user?.role === "CUSTOMER",
  });
  if (!trip) return undefined;
  return trip.needsPayment
    ? { href: `/checkout/${trip.bookingId}`, label: "Pay for your trip" }
    : { href: `/bookings/${trip.bookingId}/track`, label: "Current trip" };
}
