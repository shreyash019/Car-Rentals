import type { DriverPosition, Point } from "@car-rentals/contracts";

/** A newer position should have arrived long before this. */
const LOST_AFTER_MS = 20_000;
const ARRIVING_METRES = 200;

export type CarPositionView = Point & {
  label: string;
  heading: number;
  /** Goes up. A position with the same or a lower number is old. */
  sequence: number;
  recordedAt: string;
  /** e.g. "Arrives in about 5 min". Missing when the car waits, or drives without a fixed end. */
  eta?: string;
  /** e.g. "3.4 km to go". */
  remaining?: string;
};

const formatDistance = (metres: number) => (metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`);

export function toCarPositionView({ latitude, longitude, heading, sequence, recordedAt, remainingMetres, etaMinutes }: DriverPosition): CarPositionView {
  const isDriving = etaMinutes > 0;
  return {
    lat: latitude,
    lng: longitude,
    label: "Your car",
    heading,
    sequence,
    recordedAt,
    eta: !isDriving ? undefined : remainingMetres <= ARRIVING_METRES ? "Arriving now" : `Arrives in about ${etaMinutes} min`,
    remaining: isDriving ? `${formatDistance(remainingMetres)} to go` : undefined,
  };
}

/** e.g. "Last seen 25 seconds ago". Missing while the position is fresh. */
export function toLastSeen(recordedAt: string, now: Date): string | undefined {
  const ageMs = now.getTime() - Date.parse(recordedAt);
  if (ageMs < LOST_AFTER_MS) return undefined;
  const seconds = Math.floor(ageMs / 1000);
  return seconds < 120 ? `Last seen ${seconds} seconds ago` : `Last seen ${Math.floor(seconds / 60)} minutes ago`;
}
