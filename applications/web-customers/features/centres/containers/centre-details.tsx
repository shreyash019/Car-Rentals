"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { CarCards } from "@/features/self-drive";
import { useCentre } from "../hooks/use-centres";
import { CentreDetailsSkeleton, CentreDetailsView } from "../views/centre-details-view";

export function CentreDetails({ centreId }: { centreId: string }) {
  const result = useCentre(centreId);
  if (result.status === "LOADING") return <CentreDetailsSkeleton />;
  if (result.status === "ERROR") {
    return (
      <>
        <h1 className="text-h2">Centre</h1>
        <LoadError title="We couldn't load this centre" {...result} />
      </>
    );
  }
  const { centre, cars, searchHref } = result;
  return <CentreDetailsView centre={centre} searchHref={searchHref} cars={cars.length > 0 && <CarCards cars={cars} />} />;
}
