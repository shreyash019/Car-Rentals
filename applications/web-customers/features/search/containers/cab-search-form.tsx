"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useCabSearchForm } from "../hooks/use-cab-search-form";
import { CabSearchFormView } from "../views/cab-search-form-view";
import { SearchFormSkeleton } from "../views/search-form-frame";

export function CabSearchForm() {
  const { options, ...form } = useCabSearchForm();
  if (options.status === "LOADING") return <SearchFormSkeleton fields={2} />;
  if (options.status === "ERROR") return <LoadError title="We couldn't load the places" {...options} />;
  return <CabSearchFormView {...form} places={options.data.places} />;
}
