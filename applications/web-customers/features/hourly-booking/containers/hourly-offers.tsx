"use client";

import { OfferList, OfferListSkeleton, SearchStatus } from "@/features/search";
import { useHourlyOffers } from "../hooks/use-hourly-offers";
import { HourlyOffersView } from "../views/hourly-offers-view";

export function HourlyOffers() {
  const results = useHourlyOffers();
  if (results.status !== "READY") {
    return <SearchStatus {...results} prompt="Choose a pickup and a start time to see prices." skeleton={<OfferListSkeleton />} />;
  }
  const { offers, ...booking } = results.data;
  return (
    <HourlyOffersView {...booking}>
      <OfferList offers={offers} totalLabel="Estimate" />
    </HourlyOffersView>
  );
}
