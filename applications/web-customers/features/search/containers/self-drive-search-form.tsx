"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useSelfDriveSearchForm } from "../hooks/use-self-drive-search-form";
import { SearchFormSkeleton } from "../views/search-form-frame";
import { SelfDriveSearchFormView } from "../views/self-drive-search-form-view";

/** With `vehicleId`, it asks only for the times. */
export function SelfDriveSearchForm({ vehicleId }: { vehicleId?: string }) {
  const { options, ...form } = useSelfDriveSearchForm(vehicleId);
  if (options.status === "LOADING") return <SearchFormSkeleton fields={vehicleId ? 2 : 3} />;
  if (options.status === "ERROR") return <LoadError title="We couldn't load the centres" {...options} />;
  return <SelfDriveSearchFormView {...form} centres={vehicleId ? undefined : options.data.centres} />;
}
