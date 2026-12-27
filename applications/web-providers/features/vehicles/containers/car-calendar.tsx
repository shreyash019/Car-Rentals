"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useCarCalendar } from "../hooks/use-car-calendar";
import { CarCalendarView } from "../views/car-calendar-view";

export function CarCalendar({ vehicleId }: { vehicleId: string }) {
  const state = useCarCalendar(vehicleId);
  if (state.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load the calendar" {...state} />;
  return <CarCalendarView {...state} />;
}
