"use client";

import { FactList, LoadError } from "@car-rentals/web-kit/views";
import { SearchCard, SelfDriveSearchForm } from "@/features/search";
import { useCar } from "../hooks/use-car";
import { CarDetailsSkeleton, CarDetailsView } from "../views/car-details-view";
import { CarOffer } from "./car-offer";

export function CarDetails({ vehicleId }: { vehicleId: string }) {
  const car = useCar(vehicleId);
  if (car.status === "LOADING") return <CarDetailsSkeleton />;
  if (car.status === "ERROR") {
    return (
      <>
        <h1>Car details</h1>
        <LoadError title="We couldn't load this car" {...car} />
      </>
    );
  }
  return (
    <CarDetailsView
      {...car}
      facts={<FactList facts={car.car.facts} />}
      search={
        <SearchCard>
          <SelfDriveSearchForm vehicleId={vehicleId} />
        </SearchCard>
      }
      offer={<CarOffer vehicleId={vehicleId} />}
    />
  );
}
