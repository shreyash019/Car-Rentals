"use client";

import type { PartnerCarView } from "@car-rentals/core";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useCarForm } from "../hooks/use-car-form";
import { CarFormView } from "../views/car-form-view";

/** Without `car` it adds a new one. */
export function CarForm({ car, onDone }: { car?: PartnerCarView; onDone?: () => void }) {
  const form = useCarForm(car, onDone);
  if (form.status === "LOADING") return <PanelSkeleton />;
  if (form.status === "ERROR") return <LoadError title="We couldn't load this form" {...form} />;
  return <CarFormView {...form} />;
}
