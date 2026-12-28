"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useHomeCentres } from "../hooks/use-home-centres";
import { HomeCentresSkeleton, HomeCentresView } from "../views/home-centres-view";

export function HomeCentres() {
  const centres = useHomeCentres();
  if (centres.status === "LOADING") return <HomeCentresSkeleton />;
  if (centres.status === "ERROR") return <LoadError title="We couldn't load the centres" {...centres} />;
  return <HomeCentresView {...centres.data} />;
}
