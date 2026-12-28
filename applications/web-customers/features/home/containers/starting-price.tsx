"use client";

import { LoadOnView } from "@car-rentals/ui";
import { useStartingPrice, type ServiceMode } from "../hooks/use-starting-price";
import { StartingPriceError, StartingPriceSkeleton, StartingPriceView } from "../views/starting-price-view";

/** Loads when someone comes near. */
export const StartingPrice = ({ mode }: { mode: ServiceMode }) => (
  <LoadOnView placeholder={<div aria-hidden="true"><StartingPriceSkeleton /></div>}>
    <LoadedPrice mode={mode} />
  </LoadOnView>
);

function LoadedPrice({ mode }: { mode: ServiceMode }) {
  const price = useStartingPrice(mode);
  if (price.status === "LOADING") return <StartingPriceSkeleton />;
  if (price.status === "ERROR") return <StartingPriceError {...price} />;
  return <StartingPriceView parts={price.data} />;
}
