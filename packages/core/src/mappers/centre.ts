import type { Centre } from "@car-rentals/contracts";
import { formatTime, localToUtc } from "./date";

export type CentreView = { id: string; name: string; address: string; phone: string; hours: string };

/** "08:00" → "8:00 am". The day doesn't matter. */
const formatClock = (time: string) => formatTime(localToUtc(`2027-01-01T${time}`));

export function toCentreView({ id, name, address, phone, opensAt, closesAt }: Centre): CentreView {
  const isAlwaysOpen = opensAt === "00:00" && closesAt === "23:59";
  return { id, name, address, phone, hours: isAlwaysOpen ? "Open 24 hours" : `${formatClock(opensAt)} – ${formatClock(closesAt)}, every day` };
}

export const toCentreMarker = ({ id, name, place }: Centre) => ({ id, label: name, kind: "place" as const, lat: place.lat, lng: place.lng });
export type CentreMarker = ReturnType<typeof toCentreMarker>;
