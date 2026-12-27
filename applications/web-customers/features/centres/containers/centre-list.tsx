"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { MAP_STYLE_URL } from "@/lib/map";
import { useCentres } from "../hooks/use-centres";
import { CentreListSkeleton, CentreListView } from "../views/centre-list-view";

export function CentreList() {
  const centres = useCentres();
  if (centres.status === "LOADING") return <CentreListSkeleton />;
  if (centres.status === "ERROR") return <LoadError title="We couldn't load the centres" {...centres} />;
  return <CentreListView {...centres.data} mapStyleUrl={MAP_STYLE_URL} />;
}
