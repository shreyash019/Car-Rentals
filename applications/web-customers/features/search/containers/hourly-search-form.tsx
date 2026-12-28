"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useHourlySearchForm } from "../hooks/use-hourly-search-form";
import { HourlySearchFormView } from "../views/hourly-search-form-view";
import { SearchFormSkeleton, type SearchFormLayout } from "../views/search-form-frame";

type HourlySearchFormProps = {
  layout?: SearchFormLayout;
  /** Runs after a complete search was sent. */
  onSearch?: () => void;
};

export function HourlySearchForm({ layout, onSearch }: HourlySearchFormProps) {
  const { options, ...form } = useHourlySearchForm(onSearch);
  if (options.status === "LOADING") return <SearchFormSkeleton fields={4} layout={layout} />;
  if (options.status === "ERROR") return <LoadError title="We couldn't load the places" {...options} />;
  return <HourlySearchFormView {...form} layout={layout} places={options.data.places} lengths={options.data.lengths} />;
}
