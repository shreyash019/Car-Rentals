import type { MapViewProps } from "@car-rentals/ui";

export type MapStyle = Pick<MapViewProps, "styleUrl" | "darkStyleUrl">;

/** Addresses of the map styles. Without the first one, maps are simple drawings. Without the second one, the map stays light in the dark theme. */
export const MAP_STYLE: MapStyle = {
  styleUrl: process.env.NEXT_PUBLIC_MAP_STYLE_URL || undefined,
  darkStyleUrl: process.env.NEXT_PUBLIC_MAP_STYLE_URL_DARK || undefined,
};

/** New Delhi, for a map without places. */
export const CITY_CENTRE = { lat: 28.6139, lng: 77.209 };
