"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { SearchStatus } from "@/features/search";
import { useCarOffer } from "../hooks/use-car-offer";
import { CarOfferView, CentreClosedView, NotFreeView } from "../views/car-offer-view";

export function CarOffer({ vehicleId }: { vehicleId: string }) {
  const offer = useCarOffer(vehicleId);
  if (offer.status === "ERROR") {
    if (offer.code === "VEHICLE_UNAVAILABLE") return <NotFreeView />;
    if (offer.code === "CENTRE_CLOSED") return <CentreClosedView />;
    return <LoadError title="We couldn't load the price" {...offer} />;
  }
  if (offer.status !== "READY") {
    return (
      <SearchStatus {...offer} title="When do you need it?" prompt="Choose a pick-up and return time to see the price." skeleton={<PanelSkeleton />} />
    );
  }
  return <CarOfferView {...offer} />;
}
