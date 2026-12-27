"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { useCarList } from "../hooks/use-car-list";
import { CarListView } from "../views/car-list-view";

export function CarList() {
  const list = useCarList();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load your cars" {...list} />;
  return <CarListView {...list} />;
}
