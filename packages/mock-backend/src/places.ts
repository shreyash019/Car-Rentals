import type { Place, PlaceOption } from "@car-rentals/contracts";
import { z } from "zod";

/** Well-known public places in Delhi NCR. They come first in every list, and the sample data uses them. */
export const PLACE_OPTIONS = [
  { id: "station", label: "New Delhi Railway Station", area: "Central Delhi", lat: 28.64351, lng: 77.22375 },
  { id: "airport", label: "Delhi Airport, Terminal 3", area: "South West Delhi", lat: 28.555, lng: 77.0845 },
  { id: "market", label: "Khan Market", area: "Central Delhi", lat: 28.5993, lng: 77.22661 },
  { id: "tech-park", label: "Cyber City", area: "Gurugram", lat: 28.49599, lng: 77.08765 },
  { id: "gurugram-metro", label: "Millennium City Centre Metro", area: "Gurugram", lat: 28.4593, lng: 77.0727 },
  { id: "noida-market", label: "Sector 18 Market", area: "Noida", lat: 28.57143, lng: 77.32538 },
  { id: "noida-metro", label: "Sector 62 Metro", area: "Noida", lat: 28.617, lng: 77.3736 },
  { id: "expo", label: "India Expo Mart", area: "Greater Noida", lat: 28.4616, lng: 77.4999 },
  { id: "ghaziabad-metro", label: "Vaishali Metro", area: "Ghaziabad", lat: 28.6497, lng: 77.3396 },
  { id: "hospital", label: "AIIMS Hospital", area: "South Delhi", lat: 28.5674, lng: 77.2096 },
  { id: "university", label: "Delhi University", area: "North Delhi", lat: 28.6882, lng: 77.2148 },
  { id: "bus-terminal", label: "Kashmere Gate Bus Terminal", area: "North Delhi", lat: 28.6687, lng: 77.2304 },
  { id: "stadium", label: "Jawaharlal Nehru Stadium", area: "South Delhi", lat: 28.5838, lng: 77.23 },
  { id: "garden", label: "Lodhi Garden", area: "Central Delhi", lat: 28.5903, lng: 77.2203 },
] as const satisfies PlaceOption[];

type PlaceId = (typeof PLACE_OPTIONS)[number]["id"];

/** The place as a booking stores it. */
export function samplePlace(id: PlaceId): Place {
  const place = PLACE_OPTIONS.find((p) => p.id === id);
  if (!place) throw new Error(`Sample data is wrong: no place ${id}`);
  return { id: place.id, label: place.label, lat: place.lat, lng: place.lng };
}

const PlaceFileSchema = z.object({
  kinds: z.array(z.string()),
  districts: z.array(z.string()),
  /** ID, name, kind, name of the area around it (or empty), district, lat, lng. */
  places: z.array(z.tuple([z.string(), z.string(), z.int(), z.string(), z.int(), z.number(), z.number()])),
});

let loading: Promise<PlaceOption[]> | undefined;

async function readPlaces(): Promise<PlaceOption[]> {
  const { kinds, districts, places } = PlaceFileSchema.parse((await import("./data/ncr-places.json")).default);
  const downloaded = places.map(([id, label, kind, around, district, lat, lng]): PlaceOption => {
    const where = [around, districts[district]].filter(Boolean).join(", ");
    return { id, label, area: `${kinds[kind] ?? "Place"} in ${where}`, lat, lng };
  });
  return [...PLACE_OPTIONS, ...downloaded];
}

/**
 * All places: metro stations, areas, hospitals, malls and hotels. Downloaded once from OpenStreetMap
 * (© OpenStreetMap contributors, ODbL) on 2026-12-28. Names and positions only.
 * It never fails: without the file there are only the well-known places, and the next request tries again.
 */
export function loadPlaces(): Promise<PlaceOption[]> {
  loading ??= readPlaces().catch(() => {
    loading = undefined;
    return [...PLACE_OPTIONS];
  });
  return loading;
}
