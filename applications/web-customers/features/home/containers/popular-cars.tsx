"use client";

import { LoadOnView } from "@car-rentals/ui";
import { LoadError } from "@car-rentals/web-kit/views";
import { usePopularCars } from "../hooks/use-popular-cars";
import { PopularCarsSkeleton, PopularCarsView } from "../views/popular-cars-view";

/** Loads when someone comes near. */
export const PopularCars = () => (
  <LoadOnView placeholder={<div aria-hidden="true"><PopularCarsSkeleton /></div>}>
    <LoadedCars />
  </LoadOnView>
);

function LoadedCars() {
  const cars = usePopularCars();
  if (cars.status === "LOADING") return <PopularCarsSkeleton />;
  if (cars.status === "ERROR") return <LoadError title="We couldn't load the cars" {...cars} />;
  return <PopularCarsView cars={cars.data} />;
}
