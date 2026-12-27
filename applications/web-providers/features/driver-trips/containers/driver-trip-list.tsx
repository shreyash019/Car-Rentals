"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { useDriverTripList } from "../hooks/use-driver-trip-list";
import { DriverTripListView } from "../views/driver-trip-list-view";

export function DriverTripList() {
  const list = useDriverTripList();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load your trips" {...list} />;
  return <DriverTripListView {...list} />;
}
