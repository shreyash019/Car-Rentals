"use client";

import { Card, Tabs } from "@car-rentals/ui";
import { CabSearchForm } from "./cab-search-form";
import { HourlySearchForm } from "./hourly-search-form";
import { SelfDriveSearchForm } from "./self-drive-search-form";

const TABS = [
  { value: "cab", label: "Cab", content: <CabSearchForm /> },
  { value: "hourly", label: "Hourly", content: <HourlySearchForm /> },
  { value: "self-drive", label: "Self-drive", content: <SelfDriveSearchForm /> },
];

/** Search box for all three modes. */
export function HomeSearch() {
  return (
    <Card className="w-full max-w-3xl">
      {/* keepMounted: what someone typed is still there after changing tabs. */}
      <Tabs label="How do you want to travel?" items={TABS} variant="pills" fullWidth keepMounted />
    </Card>
  );
}
