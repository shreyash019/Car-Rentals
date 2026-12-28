"use client";

import { LoadOnView } from "@car-rentals/ui";
import { LoadError } from "@car-rentals/web-kit/views";
import { useHomeOffers } from "../hooks/use-home-offers";
import { HomeOffersSkeleton, HomeOffersView, OffersSection } from "../views/home-offers-view";

/** Loads when someone comes near. */
export const HomeOffers = () => (
  <LoadOnView
    placeholder={
      <OffersSection>
        <div aria-hidden="true">
          <HomeOffersSkeleton />
        </div>
      </OffersSection>
    }
  >
    <LoadedOffers />
  </LoadOnView>
);

/** Without an offer, the whole part is missing. */
function LoadedOffers() {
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
