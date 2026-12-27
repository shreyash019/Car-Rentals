import type { ReactNode } from "react";
import type { CabOffersView as CabOffers } from "@car-rentals/core";
import { TripMap } from "./trip-map";

type CabOffersViewProps = Omit<CabOffers, "offers"> & { mapStyleUrl?: string; children: ReactNode };

export function CabOffersView({ distance, map, mapStyleUrl, children }: CabOffersViewProps) {
  return (
    <section aria-labelledby="cab-offers" className="grid gap-gutter lg:grid-cols-[3fr_2fr]">
      <div className="flex min-w-0 flex-col gap-4">
        <h2 id="cab-offers">Choose a car type</h2>
        <p role="status" className="text-muted-foreground">
          Your trip is about {distance}.
        </p>
        {children}
      </div>
      <TripMap map={map} styleUrl={mapStyleUrl} className="lg:sticky lg:top-24 lg:self-start" />
    </section>
  );
}
