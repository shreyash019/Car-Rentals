"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { SearchStatus } from "@/features/search";
import { useCars } from "../hooks/use-cars";
import { CarListSkeleton, CarListView } from "../views/car-list-view";

export function CarList() {
  const results = useCars();
  if (results.status === "ERROR") return <LoadError title="We couldn't load the results" {...results} />;
  if (results.status !== "READY") {
    return <SearchStatus {...results} prompt="Choose a pick-up and return time." skeleton={<CarListSkeleton />} />;
  }
  return <CarListView {...results} />;
}
