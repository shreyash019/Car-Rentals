"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { useOfferForm, useOffers } from "../hooks/use-offers";
import { OfferFormView, OfferListView } from "../views/offer-views";

export function Offers() {
  const offers = useOffers();
  if (offers.status === "LOADING") return <ListSkeleton />;
  if (offers.status === "ERROR") return <LoadError title="We couldn't load the offers" {...offers} />;
  return (
    <>
      <NewOffer offerCount={offers.offers.length} />
      <OfferListView {...offers} />
    </>
  );
}

function NewOffer({ offerCount }: { offerCount: number }) {
  return <OfferFormView {...useOfferForm(offerCount)} />;
}
