import type { Booking, CabBooking, HourlyBooking, Point, TripLocation, VehicleType } from "@car-rentals/contracts";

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

/** An hourly car leaves for the pickup place this long before the start. */
const LEAVES_BEFORE_MS = 60 * 60_000;

/** A round trip near the pickup place, because nobody knows where an hourly customer wants to go. */
const ROUND_TRIP = [[0, 0], [0.01, 0.009], [0.019, 0.002], [0.015, -0.014], [0.003, -0.018], [0, 0]] as const;

function comingTo(pickup: Point, vehicleType: VehicleType, sinceMs: number, now: Date) {
  const from = { lat: round(pickup.lat + 0.012), lng: round(pickup.lng - 0.016) };
  const part = Math.min(1, Math.max(0, (now.getTime() - sinceMs) / DRIVE_MS));
  return { position: between(from, pickup, part), route: [from, pickup], minutes: ETA_MINUTES[vehicleType] * (1 - part) };
}

function locateHourlyCar(booking: HourlyBooking, now: Date): TripLocation | null {
  const pickup = toPoint(booking.pickup);
  const updatedAt = now.toISOString();
  const since = Date.parse(booking.timeline.at(-1)?.at ?? updatedAt);

  if (booking.state === "DRIVER_ASSIGNED") {
    const leavesAt = Date.parse(booking.range.start) - LEAVES_BEFORE_MS;
    if (now.getTime() < leavesAt) return null;
    const { position, route, minutes } = comingTo(pickup, booking.vehicleType, Math.max(since, leavesAt), now);
    return { position, route, etaMinutes: Math.ceil(minutes), updatedAt };
  }
  if (booking.state !== "IN_PROGRESS") return null;

  const route = ROUND_TRIP.map(([lat, lng]) => ({ lat: round(pickup.lat + lat), lng: round(pickup.lng + lng) }));
  const legs = Math.max(0, now.getTime() - since) / DRIVE_MS;
  const leg = Math.floor(legs) % (route.length - 1);
  const position = between(route[leg] ?? pickup, route[leg + 1] ?? pickup, legs % 1);
  return { position, route, etaMinutes: 0, updatedAt };
}

/** Where the car is now, worked out from the time since the last state. null when no car is on its way. */
export function locateCar(booking: Booking, now: Date): TripLocation | null {
  if (booking.mode === "SELF_DRIVE") return null;
  return booking.mode === "CAB" ? locateCab(booking, now) : locateHourlyCar(booking, now);
}

function locateCab(booking: CabBooking, now: Date): TripLocation | null {
  const [pickup, drop] = [toPoint(booking.pickup), toPoint(booking.drop)];
  const updatedAt = now.toISOString();
  const since = Date.parse(booking.timeline.at(-1)?.at ?? updatedAt);
  const atLeastOne = (minutes: number) => Math.max(1, Math.ceil(minutes));

  switch (booking.state) {
    case "DRIVER_ASSIGNED": {
      const { position, route, minutes } = comingTo(pickup, booking.vehicleType, since, now);
      return { position, route, etaMinutes: atLeastOne(minutes), updatedAt };
    }
    case "DRIVER_ARRIVED":
      return { position: pickup, route: [pickup, drop], etaMinutes: 0, updatedAt };
    case "IN_PROGRESS": {
      const part = Math.min(1, Math.max(0, (now.getTime() - since) / DRIVE_MS));
      return { position: between(pickup, drop, part), route: [pickup, drop], etaMinutes: atLeastOne(tripMinutes(booking.distanceKm) * (1 - part)), updatedAt };
    }
    default:
      return null;
  }
}
