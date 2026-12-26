import type { ReactNode } from "react";
import type { CabOffersView as CabOffers } from "@car-rentals/core";
import { MapView } from "@car-rentals/ui";

type CabOffersViewProps = Omit<CabOffers, "offers"> & { children: ReactNode };

export function CabOffersView({ distance, map, children }: CabOffersViewProps) {
  return (
    <section aria-labelledby="cab-offers" className="grid gap-gutter lg:grid-cols-[3fr_2fr]">
      <div className="flex min-w-0 flex-col gap-4">
        <h2 id="cab-offers">Choose a car type</h2>
        <p role="status" className="text-muted-foreground">
          Your trip is about {distance}.
        </p>
        {children}
      </div>
      <MapView label="Your trip from pickup to drop" markers={map.markers} route={map.route} className="lg:sticky lg:top-24 lg:self-start" />
    </section>
  );
}
