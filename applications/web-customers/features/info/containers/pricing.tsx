"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { usePricing } from "../hooks/use-info";
import { InfoSkeleton } from "../views/info-skeleton";
import { PricingInfoView } from "../views/pricing-info-view";

export function Pricing() {
  const pricing = usePricing();
  if (pricing.status === "LOADING") return <InfoSkeleton />;
  if (pricing.status === "ERROR") return <LoadError title="We couldn't load the prices" {...pricing} />;
  return <PricingInfoView {...pricing.data} />;
}
