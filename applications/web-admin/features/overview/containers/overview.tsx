"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { PlatformMoney } from "@/features/earnings";
import { useOverview } from "../hooks/use-overview";
import { OverviewView } from "../views/overview-view";

export function Overview() {
  const overview = useOverview();
  if (overview.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (overview.status === "ERROR") return <LoadError title="We couldn't load the overview" {...overview} />;
  return <OverviewView {...overview} money={<PlatformMoney />} />;
}
