"use client";

import { ListSkeleton, LoadError, MoneySummaryView, PanelSkeleton } from "@car-rentals/web-kit/views";
import { usePlatformEarnings } from "../hooks/use-platform-earnings";
import { AllEarningsLink, PlatformEarningsView } from "../views/platform-earnings-view";

const FAILED = "We couldn't load the earnings";

export function PlatformEarnings() {
  const earnings = usePlatformEarnings();
  if (earnings.status === "LOADING") return <ListSkeleton />;
  if (earnings.status === "ERROR") return <LoadError title={FAILED} {...earnings} />;
  const { money, ...rest } = earnings.data;
  return (
    <PlatformEarningsView {...rest}>
      <MoneySummaryView money={money} />
    </PlatformEarningsView>
  );
}

/** For the overview. */
export function PlatformMoney() {
  const earnings = usePlatformEarnings();
  if (earnings.status === "LOADING") return <PanelSkeleton />;
  if (earnings.status === "ERROR") return <LoadError title={FAILED} {...earnings} />;
  return <MoneySummaryView money={earnings.data.money} link={<AllEarningsLink />} />;
}
