"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { CheckPanel } from "@/features/checks";
import { useCar } from "../hooks/use-car";
import { CarDetailsView } from "../views/car-details-view";
import { CarForm } from "./car-form";

export function CarDetails({ vehicleId }: { vehicleId: string }) {
  const state = useCar(vehicleId);
  if (state.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load this car" {...state} />;
  // The papers hide while the details change, so nothing gets sent without them.
  if (state.isEditing) return <CarForm car={state.car} onDone={state.onDone} />;
  return (
    <CarDetailsView {...state}>
      <CheckPanel check={state.car.check} />
    </CarDetailsView>
  );
}
