"use client";

import { useHourlySearchBar } from "../hooks/use-search-bar";
import { SearchBarView } from "../views/search-bar-view";
import { HourlySearchForm } from "./lazy-search-forms";

/** Search above the hourly prices. */
export function HourlySearchBar() {
  const { onSearch, ...bar } = useHourlySearchBar();
  return <SearchBarView {...bar} formId="hourly-search" form={<HourlySearchForm layout="row" onSearch={onSearch} />} />;
}
