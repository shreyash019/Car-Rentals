"use client";

import { SearchStatus } from "@/features/search";
import { useCars } from "../hooks/use-cars";
import { CarListSkeleton, CarListView } from "../views/car-list-view";

export function CarList() {
  const results = useCars();
  if (results.status !== "READY") {
    return <SearchStatus {...results} prompt="Choose a pick-up and return time." skeleton={<CarListSkeleton />} />;
  }
  return <CarListView {...results.data} />;
}
