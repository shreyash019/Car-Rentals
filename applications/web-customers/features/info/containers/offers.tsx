"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useOffers } from "../hooks/use-info";
import { InfoSkeleton } from "../views/info-skeleton";
import { OffersView } from "../views/offers-view";

export function Offers() {
  const offers = useOffers();
  if (offers.status === "LOADING") return <InfoSkeleton />;
  if (offers.status === "ERROR") return <LoadError title="We couldn't load the offers" {...offers} />;
  return <OffersView offers={offers.data} />;
}
