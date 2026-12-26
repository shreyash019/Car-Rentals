import type { Place, PlaceOption } from "@car-rentals/contracts";

/** Invented places in one sample city. */
export const PLACE_OPTIONS = [
  { id: "station", label: "Central Railway Station", area: "City centre", lat: 12.978, lng: 77.5695 },
  { id: "airport", label: "City Airport", area: "Far north", lat: 13.1989, lng: 77.7068 },
  { id: "market", label: "Old Market Square", area: "City centre", lat: 12.9629, lng: 77.5775 },
  { id: "tech-park", label: "Lakeside Tech Park", area: "South east", lat: 12.9279, lng: 77.6843 },
  { id: "hospital", label: "Green Cross Hospital", area: "South", lat: 12.9352, lng: 77.6101 },
  { id: "university", label: "North University", area: "North", lat: 13.0206, lng: 77.5676 },
  { id: "bus-terminal", label: "West Bus Terminal", area: "West", lat: 12.9552, lng: 77.5192 },
  { id: "stadium", label: "City Stadium", area: "City centre", lat: 12.9786, lng: 77.5996 },
  { id: "garden", label: "Rose Garden Gate", area: "South", lat: 12.9497, lng: 77.5846 },
  { id: "mall", label: "Orchard Mall", area: "East", lat: 12.9958, lng: 77.6964 },
  { id: "convention-centre", label: "Convention Centre", area: "North west", lat: 13.0628, lng: 77.4752 },
  { id: "hill-view", label: "Hill View Homes", area: "Far south", lat: 12.8452, lng: 77.6602 },
] as const satisfies PlaceOption[];

type PlaceId = (typeof PLACE_OPTIONS)[number]["id"];

/** The place as a booking stores it. */
export function samplePlace(id: PlaceId): Place {
  const place = PLACE_OPTIONS.find((p) => p.id === id);
  if (!place) throw new Error(`Sample data is wrong: no place ${id}`);
  return { id: place.id, label: place.label, lat: place.lat, lng: place.lng };
}
