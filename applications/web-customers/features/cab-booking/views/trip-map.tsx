import type { CabQuoteView } from "@car-rentals/core";
import { MapView } from "@car-rentals/ui";

type TripMapProps = { map: CabQuoteView["map"]; styleUrl?: string; className?: string };

/** Pickup, drop and the way between them, on both cab pages. */
export function TripMap({ map, styleUrl, className }: TripMapProps) {
  return (
    <MapView
      label="Your trip from pickup to drop"
      markers={map.markers}
      route={map.route}
      isRouteApproximate={map.isApproximate}
      styleUrl={styleUrl}
      className={className}
      classNames={{ map: "aspect-square sm:aspect-video lg:aspect-square" }}
    />
  );
}
