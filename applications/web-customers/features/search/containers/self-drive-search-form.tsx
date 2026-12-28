"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useSelfDriveSearchForm } from "../hooks/use-self-drive-search-form";
import { SearchFormSkeleton, type SearchFormLayout } from "../views/search-form-frame";
import { SelfDriveSearchFormView } from "../views/self-drive-search-form-view";

type SelfDriveSearchFormProps = {
  /** Asks only for the times, for this car. */
  vehicleId?: string;
  layout?: SearchFormLayout;
  /** Runs after a complete search was sent. */
  onSearch?: () => void;
};

export function SelfDriveSearchForm({ vehicleId, layout, onSearch }: SelfDriveSearchFormProps) {
  const { options, ...form } = useSelfDriveSearchForm(vehicleId, onSearch);
  if (options.status === "LOADING") return <SearchFormSkeleton fields={vehicleId ? 2 : 3} layout={layout} />;
  if (options.status === "ERROR") return <LoadError title="We couldn't load the centres" {...options} />;
  return <SelfDriveSearchFormView {...form} layout={layout} centres={vehicleId ? undefined : options.data.centres} />;
}
