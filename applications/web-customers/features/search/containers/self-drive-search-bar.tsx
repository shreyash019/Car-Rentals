"use client";

import { useSelfDriveSearchBar } from "../hooks/use-search-bar";
import { SearchBarView } from "../views/search-bar-view";
import { SelfDriveSearchForm } from "./self-drive-search-form";

/** Search above the car list. */
export function SelfDriveSearchBar() {
  const { onSearch, ...bar } = useSelfDriveSearchBar();
  return <SearchBarView {...bar} formId="self-drive-search" form={<SelfDriveSearchForm layout="row" onSearch={onSearch} />} />;
}
