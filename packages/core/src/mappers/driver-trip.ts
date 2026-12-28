import type { DriverHome, DriverTrip, DriverTripDetails, RentalMode, TripLocation, TripRequest } from "@car-rentals/contracts";
import type { BookingTab } from "../forms/bookings";
import { toTab } from "./booking-list";
import { formatDateTime, formatRange } from "./date";
import type { Fact } from "./facts";
import { formatMinutes } from "./length";
import { paiseToRupees } from "./money";
import { BOOKING_STATE_VIEWS, MODE_LABELS, type StateView } from "./state";
import { toLiveCarView, toTimeline, toTripMap, type LiveCarView, type TimelineEntryView, type TripView } from "./trip";

type TripMap = Pick<TripView, "mapLabel" | "markers" | "route">;

export type TripRequestView = TripMap & {
  bookingId: string;
  pickup: string;
  drop: string;
  /** e.g. "About 6 min to the pickup". */
  toPickup: string;
  distance: string;
  car: string;
  /** Rupees. */
  earn: number;
  expiresAt: string;
};

export type DriverTripView = {
  id: string;
  mode: RentalMode;
  modeLabel: string;
  state: StateView;
  when: string;
  where: string;
  customer: string;
  car: string;
  tab: BookingTab;
  /** For sorting. */
  startsAt: string;
};

export type DriverHomeView = {
  firstName: string;
  isOnline: boolean;
  isApproved: boolean;
  /** Why the driver can't go online yet. Missing when the licence is approved, or the driver is blocked. */
  licence?: { needsYou: boolean; message: string };
  /** Set while an admin blocks the driver. */
  blockedReason?: string;
  request?: TripRequestView;
  /** The trip that is going on. */
  current?: DriverTripView;
  /** Trips that start later. */
  next: DriverTripView[];
  today: { trips: number; earned: number };
};

export type DriverTripDetailsView = DriverTripView &
  TripMap & {
    title: string;
    message: string;
    /** What the driver does next. Missing when the trip is over. */
    step?: "ARRIVE" | "WAIT" | "START" | "FINISH";
    /** The driver has to report the km at the end. */
    needsKm: boolean;
    /** Another driver can still take over. */
    canCancel: boolean;
    cancelNote: string;
    /** A car is on its way, so look for it. */
    hasCar: boolean;
    /** For the key of a cancellation. */
    driverId: string;
    phone?: string;
    facts: Fact[];
    earning?: { label: string; amount: number };
    timeline: TimelineEntryView[];
  };

const toMap = (pickup: DriverTrip["pickup"], drop?: DriverTrip["pickup"]): TripMap => ({
  mapLabel: drop ? `Trip from ${pickup.label} to ${drop.label}` : `Pickup at ${pickup.label}`,
  ...toTripMap(pickup, drop),
});

export function toTripRequestView({ bookingId, pickup, drop, distanceKm, etaMinutes, vehicle, earnPaise, expiresAt }: TripRequest): TripRequestView {
  return {
    bookingId,
    pickup: pickup.label,
    drop: drop.label,
    toPickup: `About ${etaMinutes} min to the pickup`,
    distance: `${distanceKm} km`,
    car: `${vehicle.name}, ${vehicle.plate}`,
    earn: paiseToRupees(earnPaise),
    expiresAt,
    ...toMap(pickup, drop),
  };
}

export function toDriverTripView(trip: DriverTrip): DriverTripView {
  return {
    id: trip.id,
    mode: trip.mode,
    modeLabel: MODE_LABELS[trip.mode],
    state: BOOKING_STATE_VIEWS[trip.state],
    when: formatRange(trip.range),
    where: trip.mode === "CAB" ? `${trip.pickup.label} → ${trip.drop.label}` : `From ${trip.pickup.label}`,
    customer: trip.customerName,
    car: `${trip.vehicle.name}, ${trip.vehicle.plate}`,
    tab: toTab(trip),
    startsAt: trip.range.start,
  };
}

function toLicenceNote({ state, blockedReason, rejectionReason }: DriverHome["driver"]): DriverHomeView["licence"] {
  if (state === "APPROVED" || blockedReason) return undefined;
  if (state === "DRAFT") return { needsYou: true, message: "Send us your driving licence first. Your partner can do this too." };
  if (state === "REJECTED") return { needsYou: true, message: `Please send your driving licence again. ${rejectionReason ?? "We couldn't approve it."}` };
  return { needsYou: false, message: "We're checking your driving licence. This usually takes up to two working days." };
}

export function toDriverHomeView({ driver, request, trips, today }: DriverHome): DriverHomeView {
  const views = trips.map(toDriverTripView);
  const current = views.find((t) => t.tab === "active");
  return {
    firstName: driver.name.split(" ")[0] ?? driver.name,
    isOnline: driver.isOnline,
    isApproved: driver.state === "APPROVED",
    licence: toLicenceNote(driver),
    blockedReason: driver.blockedReason,
    request: request && toTripRequestView(request),
    current,
    next: views.filter((t) => t !== current),
    today: { trips: today.trips, earned: paiseToRupees(today.earnPaise) },
  };
}

function toStep(trip: DriverTrip, now: Date): DriverTripDetailsView["step"] {
  const { state } = trip;
  if (state === "DRIVER_ASSIGNED") {
    if (trip.mode === "CAB") return "ARRIVE";
    return now < new Date(trip.startFrom) ? "WAIT" : "START";
  }
  if (state === "DRIVER_ARRIVED") return "START";
  return state === "IN_PROGRESS" ? "FINISH" : undefined;
}

function toText(trip: DriverTrip): [title: string, message: string] {
  const { customerName: customer, pickup, range } = trip;
  switch (trip.state) {
    case "DRIVER_ASSIGNED":
      return trip.mode === "CAB"
        ? [`Pick up ${customer}`, `Drive to ${pickup.label}, then say that you're there.`]
        : [`Pick up ${customer}`, `Be at ${pickup.label} on ${formatDateTime(range.start)}. Ask for the start code there. You can start the trip from ${formatDateTime(trip.startFrom)}.`];
    case "DRIVER_ARRIVED":
      return [`Wait for ${customer}`, "Ask for the start code when they are at the car."];
    case "IN_PROGRESS":
      return trip.mode === "CAB"
        ? [`Drive ${customer} to ${trip.drop.label}`, "Finish the trip when you're there."]
        : [`Drive ${customer}`, `The booking ends on ${formatDateTime(range.end)}.`];
    case "COMPLETED":
      return ["Trip finished", trip.mode === "CAB" ? `${customer} pays in the app. You don't take any money.` : "Any difference is settled in the app. You don't take any money."];
    default:
      return ["This trip was cancelled", "You have nothing to do."];
  }
}

function toFacts(trip: DriverTrip): Fact[] {
  const { customer, car, when } = toDriverTripView(trip);
  const base: Fact[] = [{ label: "Customer", value: customer }];
  if (trip.mode === "CAB") {
    return [
      ...base,
      { label: "From", value: trip.pickup.label },
      { label: "To", value: trip.drop.label },
      { label: "Distance", value: `${trip.distanceKm} km` },
      { label: "Car", value: car },
    ];
  }
  return [
    ...base,
    { label: "Pickup", value: trip.pickup.label },
    { label: "When", value: when },
    ...(trip.used
      ? [
          { label: "Time used", value: formatMinutes(trip.used.minutes) },
          { label: "Distance driven", value: `${trip.used.km} km` },
        ]
      : [{ label: "Expected distance", value: `${trip.expectedKm} km` }]),
    { label: "Car", value: car },
  ];
}

export function toDriverTripDetailsView({ trip, earnPaise }: DriverTripDetails, now: Date): DriverTripDetailsView {
  const step = toStep(trip, now);
  const [title, message] = toText(trip);
  return {
    ...toDriverTripView(trip),
    ...toMap(trip.pickup, trip.mode === "CAB" ? trip.drop : undefined),
    title,
    message,
    step,
    needsKm: trip.mode === "HOURLY",
    canCancel: step !== undefined && step !== "FINISH",
    cancelNote: trip.mode === "CAB" ? "We ask another driver." : "We ask another driver of your partner. If nobody is free, the booking is cancelled.",
    hasCar: step !== undefined,
    driverId: trip.driverId,
    phone: trip.customerPhone,
    facts: toFacts(trip),
    earning: earnPaise === undefined ? undefined : { label: trip.state === "COMPLETED" ? "You earned" : "You will earn about", amount: paiseToRupees(earnPaise) },
    timeline: toTimeline(trip.timeline),
  };
}

/** The driver's own car on the map. */
export function toOwnCarView(location: TripLocation): LiveCarView {
  const { etaMinutes } = location;
  return { ...toLiveCarView(location), eta: etaMinutes > 0 ? `You arrive in about ${etaMinutes} min` : undefined };
}
