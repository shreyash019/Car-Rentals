"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useHourlySearchForm } from "../hooks/use-hourly-search-form";
import { HourlySearchFormView } from "../views/hourly-search-form-view";
import { SearchFormSkeleton } from "../views/search-form-frame";

export function HourlySearchForm() {
  const { options, ...form } = useHourlySearchForm();
  if (options.status === "LOADING") return <SearchFormSkeleton fields={4} />;
  if (options.status === "ERROR") return <LoadError title="We couldn't load the places" {...options} />;
  return <HourlySearchFormView {...form} places={options.data.places} lengths={options.data.lengths} />;
}
