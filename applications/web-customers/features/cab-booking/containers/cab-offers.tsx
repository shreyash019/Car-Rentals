"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { OfferList, OfferListSkeleton, SearchStatus } from "@/features/search";
import { useCabOffers } from "../hooks/use-cab-offers";
import { CabOffersView } from "../views/cab-offers-view";

export function CabOffers() {
  const results = useCabOffers();
  if (results.status === "ERROR") return <LoadError title="We couldn't load the results" {...results} />;
  if (results.status !== "READY") {
    return <SearchStatus {...results} prompt="Choose a pickup and a drop to see prices." skeleton={<OfferListSkeleton />} />;
  }
  const { offers, ...trip } = results.data;
  return (
    <CabOffersView {...trip}>
      <OfferList offers={offers} totalLabel="Fare" />
    </CabOffersView>
  );
}
