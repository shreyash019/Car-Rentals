import type { ReactNode, RefObject } from "react";
import type { CabQuoteView } from "@car-rentals/core";
import { MapLayout, MapView, type MapMarker, type MapPoint, type MapViewProps } from "@car-rentals/ui";

type CabLayoutViewProps = {
  title: string;
  titleRef?: RefObject<HTMLHeadingElement | null>;
  /** Pickup, drop and the way between them. Without it, the map shows the city. */
  map?: CabQuoteView["map"];
  mapStyle: Pick<MapViewProps, "styleUrl" | "darkStyleUrl">;
  cityCentre: MapPoint;
  action?: ReactNode;
  children: ReactNode;
};

/** One list for every render, so the map stays where it is. */
const NO_MARKERS: MapMarker[] = [];

/** Panel and map of both cab pages. */
export function CabLayoutView({ title, titleRef, map, mapStyle, cityCentre, action, children }: CabLayoutViewProps) {
  return (
    <MapLayout
      action={action}
      map={
        <MapView
          {...mapStyle}
          isFullSize
          label={map ? "Your trip from pickup to drop" : "Map of the city"}
          markers={map?.markers ?? NO_MARKERS}
          route={map?.route}
          isRouteApproximate={map?.isApproximate}
          centre={cityCentre}
        />
      }
    >
      <h1 ref={titleRef} tabIndex={titleRef && -1} className="scroll-mt-4 text-h2 outline-none">
        {title}
      </h1>
      {children}
    </MapLayout>
  );
}
