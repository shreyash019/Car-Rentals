"use client";

import { ListSkeleton, LoadError, MoneySummaryView } from "@car-rentals/web-kit/views";
import { useEarnings } from "../hooks/use-earnings";
import { EarningsView } from "../views/earnings-view";

export function Earnings() {
  const earnings = useEarnings();
  if (earnings.status === "LOADING") return <ListSkeleton />;
  if (earnings.status === "ERROR") return <LoadError title="We couldn't load your earnings" {...earnings} />;
  return (
    <EarningsView
      {...earnings.list}
      money={<MoneySummaryView money={earnings.data.money} />}
      drivers={earnings.data.drivers}
      emptyNote="A booking counts when it is finished and everything is paid. We pay every Monday for the week before."
      note={`The platform keeps ${earnings.data.fee} of the price without tax. Charges for a late return, fuel and damage are yours.`}
    />
  );
}
