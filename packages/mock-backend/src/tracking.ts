import type { Booking, CabBooking, DriverPosition, HourlyBooking, Point, TripLocation, TripRoute, VehicleType } from "@car-rentals/contracts";
import type { Database, TripPlayback } from "./database";
import { drivesDone, findPlayback, stateSince } from "./playback";
import { findApproach, findRoute, pointAlong, roadMetres } from "./routes";

const CITY_SPEED_KMH = 24;
/** Minutes until a car of this type can reach the pickup place. */
export const ETA_MINUTES: Record<VehicleType, number> = { HATCHBACK: 4, SEDAN: 6, SUV: 8, PREMIUM: 12 };
export const tripMinutes = (distanceKm: number) => (distanceKm / CITY_SPEED_KMH) * 60;

const round = (n: number) => Math.round(n * 100_000) / 100_000;

/** An hourly car leaves for the pickup place this long before the start. */
const LEAVES_BEFORE_MS = 60 * 60_000;

/** A round trip near the pickup place, because nobody knows where an hourly customer wants to go. */
const ROUND_TRIP = [[0, 0], [0.01, 0.009], [0.019, 0.002], [0.015, -0.014], [0.003, -0.018], [0, 0]] as const;

type Car = { point: Point; heading: number; way: TripRoute; remainingMetres: number; etaMinutes: number };

/** A car on its way to the end of a route. `part` is 0 to 1. */
function driveAlong(way: TripRoute, part: number, minutes: number): Car {
  return {
    ...pointAlong(way.points, part),
    way,
    remainingMetres: Math.round(roadMetres(way) * (1 - part)),
    etaMinutes: Math.max(1, Math.ceil(minutes * (1 - part))),
  };
}

function findCab(booking: CabBooking, playback: TripPlayback | undefined, now: Date): Car | null {
  const part = Math.min(1, drivesDone(booking, playback, now));
  switch (booking.state) {
    case "DRIVER_ASSIGNED":
      return driveAlong(findApproach(booking.pickup), part, ETA_MINUTES[booking.vehicleType]);
    case "DRIVER_ARRIVED": {
      const way = findRoute(booking.pickup, booking.drop);
      return { ...pointAlong(way.points, 0), way, remainingMetres: 0, etaMinutes: 0 };
    }
    case "IN_PROGRESS":
      return driveAlong(findRoute(booking.pickup, booking.drop), part, tripMinutes(booking.distanceKm));
    default:
      return null;
  }
}

function findHourlyCar(booking: HourlyBooking, now: Date): Car | null {
  const { pickup, state } = booking;
  if (state === "DRIVER_ASSIGNED") {
    const leavesAt = Date.parse(booking.range.start) - LEAVES_BEFORE_MS;
    if (now.getTime() < leavesAt) return null;
    const part = Math.min(1, drivesDone(booking, undefined, now, Math.max(stateSince(booking), leavesAt)));
    const car = driveAlong(findApproach(pickup), part, ETA_MINUTES[booking.vehicleType]);
    return part === 1 ? { ...car, etaMinutes: 0 } : car;
  }
  if (state !== "IN_PROGRESS") return null;

  const points = ROUND_TRIP.map(([lat, lng]) => ({ lat: round(pickup.lat + lat), lng: round(pickup.lng + lng) }));
  const legs = drivesDone(booking, undefined, now);
  const leg = Math.floor(legs) % (points.length - 1);
  return { ...pointAlong(points.slice(leg, leg + 2), legs % 1), way: { points, isApproximate: true }, remainingMetres: 0, etaMinutes: 0 };
}

function findCar(db: Database, booking: Booking, now: Date): Car | null {
  if (booking.mode === "SELF_DRIVE") return null;
  return booking.mode === "CAB" ? findCab(booking, findPlayback(db, booking.id), now) : findHourlyCar(booking, now);
}

/** Where the car is now, worked out from the time of the trip. null when no car is on its way. */
export function locateCar(db: Database, booking: Booking, now: Date): TripLocation | null {
  const car = findCar(db, booking, now);
  if (!car) return null;
  const { point, way, etaMinutes } = car;
  return { position: point, route: way.points, isApproximate: way.isApproximate, etaMinutes, updatedAt: now.toISOString() };
}

/** What the phone of the driver reports now. While the signal is lost, this is the last report before that. */
export function reportPosition(db: Database, booking: Booking, now: Date): DriverPosition | null {
  const car = findCar(db, booking, now);
  if (!car) return null;
  const { point, heading, remainingMetres, etaMinutes } = car;
  return (
    findPlayback(db, booking.id)?.lastPosition ?? {
      bookingId: booking.id,
      latitude: point.lat,
      longitude: point.lng,
      heading,
      recordedAt: now.toISOString(),
      // From the clock, so it still goes up after a reload.
      sequence: Math.max(0, Math.floor((now.getTime() - Date.parse(booking.createdAt)) / 1000)),
      remainingMetres,
      etaMinutes,
    }
  );
}
