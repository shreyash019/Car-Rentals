"use client";

import { ListSkeleton, LoadError, MoneySummaryView } from "@car-rentals/web-kit/views";
import { useDriverEarnings } from "../hooks/use-earnings";
import { EarningsView } from "../views/earnings-view";

export function DriverEarnings() {
  const earnings = useDriverEarnings();
  if (earnings.status === "LOADING") return <ListSkeleton />;
  if (earnings.status === "ERROR") return <LoadError title="We couldn't load your earnings" {...earnings} />;
  return (
    <EarningsView
      {...earnings.list}
      money={<MoneySummaryView money={earnings.data.money} />}
      emptyNote="A trip counts as soon as you finish it. Your partner pays every Monday for the week before."
      note={`You get ${earnings.data.share} of what your partner earns with a trip. Your partner pays you.`}
    />
  );
}
