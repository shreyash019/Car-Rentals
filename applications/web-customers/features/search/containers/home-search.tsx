"use client";

import { Tabs } from "@car-rentals/ui";
import { HOME_TAB_CLASSES, HomeTabLabel } from "../views/home-tabs";
import { CabSearchForm } from "./cab-search-form";
import { HourlySearchForm } from "./hourly-search-form";
import { SelfDriveSearchForm } from "./self-drive-search-form";

const TABS = [
  { value: "cab", label: <HomeTabLabel mode="cab" />, content: <CabSearchForm /> },
  { value: "hourly", label: <HomeTabLabel mode="hourly" />, content: <HourlySearchForm /> },
  { value: "self-drive", label: <HomeTabLabel mode="self-drive" />, content: <SelfDriveSearchForm /> },
];

/** Search box for all three modes. */
export function HomeSearch() {
  // keepMounted: what someone typed is still there after changing tabs.
  return <Tabs label="How do you want to travel?" items={TABS} variant="pills" fullWidth keepMounted classNames={HOME_TAB_CLASSES} />;
}
