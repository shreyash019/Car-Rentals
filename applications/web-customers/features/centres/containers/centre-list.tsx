"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useCentres } from "../hooks/use-centres";
import { CentreListSkeleton, CentreListView } from "../views/centre-list-view";

export function CentreList() {
  const centres = useCentres();
  if (centres.status === "LOADING") return <CentreListSkeleton />;
  if (centres.status === "ERROR") return <LoadError title="We couldn't load the centres" {...centres} />;
  return <CentreListView {...centres.data} />;
}
