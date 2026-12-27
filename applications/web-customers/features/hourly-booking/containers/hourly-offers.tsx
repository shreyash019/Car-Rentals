"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { OfferList, OfferListSkeleton, SearchStatus } from "@/features/search";
import { useHourlyOffers } from "../hooks/use-hourly-offers";
import { HourlyOffersView, NoCarFreeView } from "../views/hourly-offers-view";

export function HourlyOffers() {
  const results = useHourlyOffers();
  if (results.status === "ERROR") return <LoadError title="We couldn't load the results" {...results} />;
  if (results.status !== "READY") {
    return <SearchStatus {...results} prompt="Choose a pickup and a start time to see prices." skeleton={<OfferListSkeleton />} />;
  }
  const { search, problem, offers, busyId, onChoose } = results;
  return (
    <HourlyOffersView {...search} problem={problem}>
      {offers.length > 0 ? (
        <OfferList offers={offers} totalLabel="Estimate" linkLabel="Log in to book" busyId={busyId} onChoose={onChoose} />
      ) : (
        <NoCarFreeView />
      )}
    </HourlyOffersView>
  );
}
