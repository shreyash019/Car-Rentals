"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { TripCards } from "@/features/driver-trips";
import { DriverMoney } from "@/features/earnings";
import { useDriverHome } from "../hooks/use-driver-home";
import { DriverHomeView } from "../views/driver-home-view";
import { TripRequest } from "./trip-request";

export function DriverHome() {
  const state = useDriverHome();
  if (state.status === "LOADING") return <PanelSkeleton />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load your trips" {...state} />;
  const { request, current, next } = state.home;
  // The key gives each request its own countdown and buttons.
  return (
    <DriverHomeView
      {...state}
      money={<DriverMoney />}
      request={request && <TripRequest key={request.bookingId} request={request} />}
      current={current && <TripCards trips={[current]} titleAs="h3" />}
      next={next.length > 0 && <TripCards trips={next} titleAs="h3" />}
    />
  );
}
