"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useHomeOffers } from "../hooks/use-home-offers";
import { HomeOffersSkeleton, HomeOffersView, OffersSection } from "../views/home-offers-view";

/** Without an offer, the whole part is missing. */
export function HomeOffers() {
  const offers = useHomeOffers();
  if (offers.status === "READY" && offers.data.length === 0) return null;
  return (
    <OffersSection>
      {offers.status === "LOADING" && <HomeOffersSkeleton />}
      {offers.status === "ERROR" && <LoadError title="We couldn't load the offers" {...offers} />}
      {offers.status === "READY" && <HomeOffersView offers={offers.data} />}
    </OffersSection>
  );
}
