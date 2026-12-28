"use client";

import { LoadError, MoneySummaryView, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useDriverMoney, usePartnerMoney } from "../hooks/use-earnings";
import { AllEarningsLink } from "../views/all-earnings-link";

const FAILED = "We couldn't load your earnings";

/** For the dashboard of a partner. */
export function PartnerMoney() {
  const money = usePartnerMoney();
  if (money.status === "LOADING") return <PanelSkeleton />;
  if (money.status === "ERROR") return <LoadError title={FAILED} {...money} />;
  return <MoneySummaryView money={money.data} link={<AllEarningsLink href="/earnings" />} />;
}

/** For the first page of a driver. */
export function DriverMoney() {
  const money = useDriverMoney();
  if (money.status === "LOADING") return <PanelSkeleton />;
  if (money.status === "ERROR") return <LoadError title={FAILED} {...money} />;
  return <MoneySummaryView money={money.data} link={<AllEarningsLink href="/driver/earnings" />} />;
}
