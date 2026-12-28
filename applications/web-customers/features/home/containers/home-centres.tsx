"use client";

import { LoadOnView } from "@car-rentals/ui";
import { LoadError } from "@car-rentals/web-kit/views";
import { useHomeCentres } from "../hooks/use-home-centres";
import { HomeCentresSkeleton, HomeCentresView } from "../views/home-centres-view";

/** Loads when someone comes near. */
export const HomeCentres = () => (
  <LoadOnView placeholder={<div aria-hidden="true"><HomeCentresSkeleton /></div>}>
    <LoadedCentres />
  </LoadOnView>
);

function LoadedCentres() {
  const centres = useHomeCentres();
  if (centres.status === "LOADING") return <HomeCentresSkeleton />;
  if (centres.status === "ERROR") return <LoadError title="We couldn't load the centres" {...centres} />;
  return <HomeCentresView {...centres.data} />;
}
