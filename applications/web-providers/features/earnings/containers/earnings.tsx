"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { useEarnings } from "../hooks/use-earnings";
import { EarningsView } from "../views/earnings-view";

export function Earnings() {
  const earnings = useEarnings();
  if (earnings.status === "LOADING") return <ListSkeleton />;
  if (earnings.status === "ERROR") return <LoadError title="We couldn't load your earnings" {...earnings} />;
  return <EarningsView {...earnings} />;
}
