import type { Booking, Point, TripLocation, VehicleType } from "@car-rentals/contracts";

const CITY_SPEED_KMH = 24;
/** Minutes until a car of this type can reach the pickup place. */
export const ETA_MINUTES: Record<VehicleType, number> = { HATCHBACK: 4, SEDAN: 6, SUV: 8, PREMIUM: 12 };
export const tripMinutes = (distanceKm: number) => (distanceKm / CITY_SPEED_KMH) * 60;

/** The demo is faster than real life: every drive takes this long. The car then waits for the next state. */
const DRIVE_MS = 45_000;

const round = (n: number) => Math.round(n * 100_000) / 100_000;

function between(from: Point, to: Point, part: number): Point {
  return { lat: round(from.lat + (to.lat - from.lat) * part), lng: round(from.lng + (to.lng - from.lng) * part) };
}

const toPoint = ({ lat, lng }: Point): Point => ({ lat, lng });

/** Where the car is now, worked out from the time since the last state. null when no car is on its way. */
export function locateCar(booking: Booking, now: Date): TripLocation | null {
  if (booking.mode !== "CAB") return null;
  const [pickup, drop] = [toPoint(booking.pickup), toPoint(booking.drop)];
  const updatedAt = now.toISOString();

  if (booking.state === "DRIVER_ARRIVED") return { position: pickup, route: [pickup, drop], etaMinutes: 0, updatedAt };
  if (booking.state !== "DRIVER_ASSIGNED" && booking.state !== "IN_PROGRESS") return null;

  const isComing = booking.state === "DRIVER_ASSIGNED";
  const [from, to] = isComing ? [{ lat: round(pickup.lat + 0.012), lng: round(pickup.lng - 0.016) }, pickup] : [pickup, drop];
  const minutes = isComing ? ETA_MINUTES[booking.vehicleType] : tripMinutes(booking.distanceKm);
  const since = Date.parse(booking.timeline.at(-1)?.at ?? updatedAt);
  const part = Math.min(1, Math.max(0, (now.getTime() - since) / DRIVE_MS));
  return { position: between(from, to, part), route: [from, to], etaMinutes: Math.max(1, Math.ceil(minutes * (1 - part))), updatedAt };
}
