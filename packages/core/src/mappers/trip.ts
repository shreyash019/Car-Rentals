import type { BookingDetails, CabBooking, CabBookingState, Place, Point, TripLocation } from "@car-rentals/contracts";
import { isOpenCabState, toCheckoutStatus } from "./checkout";
import { formatDateTime } from "./date";
import { formatRupees, paiseToRupees } from "./money";
import { BOOKING_STATE_VIEWS, type StateView } from "./state";

type Marker = Point & { id: string; label: string; kind: "pickup" | "drop" | "car" };

export type TimelineEntryView = { id: string; title: string; time: string; isCurrent: boolean };

export type TripView = {
  id: string;
  state: StateView;
  title: string;
  message: string;
  isSearching: boolean;
  /** The trip can still change, so keep asking for news. */
  isOpen: boolean;
  /** A car is on its way or driving, so it has a place on the map. */
  hasCar: boolean;
  canCancel: boolean;
  /** Only while the driver needs it. */
  startCode?: string;
  driver?: { name: string; phone: string; rating: number; car: string; plate: string };
  from: string;
  to: string;
  /** e.g. "₹95". */
  fare: string;
  markers: Marker[];
  route: Point[];
  timeline: TimelineEntryView[];
  /** What the customer can do now that the trip is over. */
  next?: "PAY" | "RECEIPT" | "SEARCH_AGAIN";
  /** Place IDs, to search for the same trip again. */
  places: { pickup?: string; drop?: string };
};

export type LiveCarView = { marker: Marker; route: Point[]; eta?: string };

export const toTimeline = (timeline: { state: keyof typeof BOOKING_STATE_VIEWS; at: string }[]): TimelineEntryView[] =>
  timeline.map((entry, i) => ({
    id: `${i}-${entry.state}`,
    title: BOOKING_STATE_VIEWS[entry.state].label,
    time: formatDateTime(entry.at),
    isCurrent: i === timeline.length - 1,
  }));

/** Pins and line for a trip between two places. */
export function toTripMap(pickup: Place, drop: Place): { markers: Marker[]; route: Point[] } {
  const point = ({ lat, lng }: Place): Point => ({ lat, lng });
  return {
    markers: [
      { id: "pickup", kind: "pickup", label: pickup.label, ...point(pickup) },
      { id: "drop", kind: "drop", label: drop.label, ...point(drop) },
    ],
    route: [point(pickup), point(drop)],
  };
}

function toText(booking: CabBooking, driverName: string, isPaid: boolean): { title: string; message: string } {
  const texts: Record<CabBookingState, [title: string, message: string]> = {
    REQUESTED: ["Finding a driver", "We're asking drivers near your pickup place. This usually takes less than a minute."],
    SEARCHING_DRIVER: booking.timeline.some((entry) => entry.state === "DRIVER_ASSIGNED")
      ? ["Finding another driver", "Your driver had to cancel. We're looking for a new one. Your fare stays the same."]
      : ["Finding a driver", "We're asking drivers near your pickup place. This usually takes less than a minute."],
    DRIVER_ASSIGNED: ["Your driver is on the way", `Wait for ${driverName} at ${booking.pickup.label}.`],
    DRIVER_ARRIVED: ["Your driver is here", `Check the number plate, then tell ${driverName} your start code.`],
    IN_PROGRESS: ["You're on your way", `${driverName} is driving you to ${booking.drop.label}.`],
    COMPLETED: isPaid
      ? ["Trip finished and paid", "Thank you for travelling with us."]
      : ["You've arrived", "Pay for your trip to get the receipt."],
    NO_DRIVER_FOUND: ["No driver is free right now", "You haven't paid anything. Try again in a few minutes, or choose another car type."],
    CANCELLED: ["This trip was cancelled", "You haven't paid anything."],
  };
  const [title, message] = texts[booking.state];
  return { title, message };
}

const WAITING_FOR_CODE: ReadonlySet<CabBookingState> = new Set(["DRIVER_ASSIGNED", "DRIVER_ARRIVED"]);

function toNext(booking: CabBooking, isPaid: boolean): TripView["next"] {
  if (booking.state === "COMPLETED") return isPaid ? "RECEIPT" : "PAY";
  return isOpenCabState(booking.state) ? undefined : "SEARCH_AGAIN";
}

/** null when the booking isn't a cab trip. */
export function toTripView({ booking, payment, driver, vehicle }: BookingDetails): TripView | null {
  if (booking.mode !== "CAB") return null;
  const { id, state, pickup, drop, startCode } = booking;
  const isPaid = toCheckoutStatus({ booking, payment }) === "PAID";
  return {
    id,
    state: BOOKING_STATE_VIEWS[state],
    ...toText(booking, driver?.name ?? "your driver", isPaid),
    isSearching: state === "REQUESTED" || state === "SEARCHING_DRIVER",
    isOpen: isOpenCabState(state),
    hasCar: WAITING_FOR_CODE.has(state) || state === "IN_PROGRESS",
    canCancel: isOpenCabState(state) && state !== "IN_PROGRESS",
    startCode: WAITING_FOR_CODE.has(state) ? startCode : undefined,
    driver: driver && vehicle && { ...driver, car: vehicle.name, plate: vehicle.plate },
    from: pickup.label,
    to: drop.label,
    fare: formatRupees(paiseToRupees(booking.price.totalPaise)),
    ...toTripMap(pickup, drop),
    timeline: toTimeline(booking.timeline),
    next: toNext(booking, isPaid),
    places: { pickup: pickup.id, drop: drop.id },
  };
}

export function toCarView({ position, route, etaMinutes }: TripLocation): LiveCarView {
  return {
    marker: { id: "car", kind: "car", label: "Your car", ...position },
    route,
    eta: etaMinutes > 0 ? `Arrives in about ${etaMinutes} min` : undefined,
  };
}
