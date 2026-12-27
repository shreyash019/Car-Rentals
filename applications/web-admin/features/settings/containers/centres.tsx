"use client";

import type { AdminCentreView } from "@car-rentals/core";
import { ListSkeleton, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useCentre, useCentreForm, useCentreList } from "../hooks/use-centres";
import { CentreFormView, CentreListView } from "../views/centre-views";

export function CentreList() {
  const centres = useCentreList();
  if (centres.status === "LOADING") return <ListSkeleton />;
  if (centres.status === "ERROR") return <LoadError title="We couldn't load the centres" {...centres} />;
  return <CentreListView centres={centres.data} />;
}

export function CentreDetails({ centreId }: { centreId: string }) {
  const centre = useCentre(centreId);
  if (centre.status === "LOADING") return <PanelSkeleton />;
  if (centre.status === "ERROR") return <LoadError title="We couldn't load this centre" {...centre} />;
  return <ReadyCentre centre={centre.data} />;
}

function ReadyCentre({ centre }: { centre: AdminCentreView }) {
  return <CentreFormView title={centre.name} {...useCentreForm(centre)} />;
}
