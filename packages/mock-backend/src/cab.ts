import type { CabBooking, CabQuote, User } from "@car-rentals/contracts";
import { VehicleTypeSchema } from "@car-rentals/contracts";
import type { Database } from "./database";
import { fail } from "./errors";
import { findRequest, nextId, pickDriver, sendRequest } from "./lifecycle";
import { samplePlace } from "./places";
import { priceCab } from "./pricing";
import { ETA_MINUTES, tripMinutes } from "./tracking";
import { moveBooking } from "./transitions";

type CabTrip = Pick<CabQuote, "price" | "distanceKm" | "vehicleType"> & CabQuote["request"];

/** A new cab trip that looks for a driver. It isn't saved yet. */
export function toCabBooking(id: string, customerId: string, trip: CabTrip, now: Date): CabBooking {
  const at = now.toISOString();
  const { price, distanceKm, vehicleType, pickup, drop } = trip;
  const end = new Date(now.getTime() + (tripMinutes(distanceKm) + ETA_MINUTES[vehicleType]) * 60_000).toISOString();
  const requested: CabBooking = {
    id,
    customerId,
    mode: "CAB",
    state: "REQUESTED",
    timeline: [{ state: "REQUESTED", at }],
    price,
    range: { start: at, end },
    pickup,
    drop,
    distanceKm,
    vehicleType,
    createdAt: at,
  };
  const searching = moveBooking(requested, "SEARCHING_DRIVER", at);
  return searching.mode === "CAB" ? searching : fail("INTERNAL_ERROR", "Not a cab trip");
}

/** With the distance by road, because the roads may not be loaded yet. */
export const SAMPLE_TRIPS = [
  { pickup: samplePlace("station"), drop: samplePlace("market"), distanceKm: 6.5 },
  { pickup: samplePlace("stadium"), drop: samplePlace("noida-market"), distanceKm: 12.8 },
  { pickup: samplePlace("garden"), drop: samplePlace("university"), distanceKm: 13.3 },
] as const;

/** A trip that this driver could take now, for the demo. Undefined when the driver is offline or busy. */
function findSampleTrip(db: Database, driverId: string, now: Date) {
  const route = SAMPLE_TRIPS[db.bookings.length % SAMPLE_TRIPS.length] ?? SAMPLE_TRIPS[0];
  const customers = db.users.filter((u) => u.role === "CUSTOMER");
  const customer = customers[db.bookings.length % customers.length];
  if (!customer || findRequest(db, driverId)) return undefined;
  for (const vehicleType of VehicleTypeSchema.options) {
    const price = priceCab(db.rates, vehicleType, route.distanceKm);
    const booking = toCabBooking("sample", customer.id, { ...route, price, vehicleType }, now);
    const pick = pickDriver(db, booking, driverId);
    if (pick) return { booking, pick };
  }
  return undefined;
}

export const canGetSampleRequest = (db: Database, user: User | undefined, now: Date) =>
  user?.role === "DRIVER" && findSampleTrip(db, user.driverId, now) !== undefined;

/** A sample customer books a cab, and this driver is asked first. */
export function sendSampleRequest(db: Database, user: User | undefined, now: Date) {
  const sample = user?.role === "DRIVER" ? findSampleTrip(db, user.driverId, now) : undefined;
  if (!sample) return fail("INVALID_STATE", "This driver can't take a trip now");
  const booking = { ...sample.booking, id: nextId(db, "booking") };
  db.bookings.push(booking);
  sendRequest(db, booking.id, sample.pick, now);
}
