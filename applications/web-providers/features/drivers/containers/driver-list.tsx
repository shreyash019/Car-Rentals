"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { useDriverList } from "../hooks/use-driver-list";
import { DriverListView } from "../views/driver-list-view";

export function DriverList() {
  const list = useDriverList();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load your drivers" {...list} />;
  return <DriverListView {...list} />;
}
