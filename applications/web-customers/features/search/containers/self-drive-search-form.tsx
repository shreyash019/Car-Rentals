"use client";

import { useSelfDriveSearchForm } from "../hooks/use-self-drive-search-form";
import { LoadError } from "../views/load-error";
import { SearchFormSkeleton } from "../views/search-form-frame";
import { SelfDriveSearchFormView } from "../views/self-drive-search-form-view";

export function SelfDriveSearchForm() {
  const { options, ...form } = useSelfDriveSearchForm();
  if (options.status === "LOADING") return <SearchFormSkeleton fields={3} />;
  if (options.status === "ERROR") return <LoadError title="We couldn't load the centres" {...options} />;
  return <SelfDriveSearchFormView {...form} centres={options.data.centres} />;
}
