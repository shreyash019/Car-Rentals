"use client";

import { Suspense, lazy, type ComponentProps } from "react";
import { SearchFormSkeleton } from "../views/search-form-frame";
import type { HourlySearchForm as HourlyForm } from "./hourly-search-form";
import type { SelfDriveSearchForm as SelfDriveForm } from "./self-drive-search-form";

// The calendar is large. In files of their own, these forms don't slow down pages without a date field.
const LazyHourlyForm = lazy(() => import("./hourly-search-form").then((file) => ({ default: file.HourlySearchForm })));
const LazySelfDriveForm = lazy(() => import("./self-drive-search-form").then((file) => ({ default: file.SelfDriveSearchForm })));

export function HourlySearchForm(props: ComponentProps<typeof HourlyForm>) {
  return (
    <Suspense fallback={<SearchFormSkeleton fields={4} layout={props.layout} />}>
      <LazyHourlyForm {...props} />
    </Suspense>
  );
}

export function SelfDriveSearchForm(props: ComponentProps<typeof SelfDriveForm>) {
  return (
    <Suspense fallback={<SearchFormSkeleton fields={props.vehicleId ? 2 : 3} layout={props.layout} />}>
      <LazySelfDriveForm {...props} />
    </Suspense>
  );
}
