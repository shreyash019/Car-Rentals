import type {
  Booking,
  BookingDetails,
  BookingState,
  CabBooking,
  CabBookingState,
  HourlyBooking,
  HourlyBookingState,
  Place,
  Point,
  TripLocation,
} from "@car-rentals/contracts";
import { toCancelNote } from "./cancel";
import { isOpenCabState, toCheckoutStatus, type CheckoutStatus } from "./checkout";
import { formatDateTime, formatTime } from "./date";
import { formatRupees, paiseToRupees } from "./money";
import { toSearchAgain, type SearchAgain } from "./search-again";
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
  /** It can change any minute, so ask often. */
  isLive: boolean;
  /** A car may be on its way or driving, so look for it. */
  hasCar: boolean;
  /** What happens to the money. Missing when the trip can't be cancelled. */
  cancelNote?: string;
  /** Only while the driver needs it. */
  startCode?: string;
  driver?: { name: string; phone: string; rating: number; car: string; plate: string };
  /** e.g. "₹95". */
  total: string;
  /** e.g. "Trip from Station to Airport". */
  mapLabel: string;
  markers: Marker[];
  route: Point[];
  timeline: TimelineEntryView[];
  /** What the customer can do now. */
  next?: "PAY" | "RECEIPT" | "SEARCH_AGAIN";
  searchAgain: SearchAgain;
};

export type LiveCarView = { marker: Marker; route: Point[]; eta?: string };

export const toTimeline = (timeline: { state: keyof typeof BOOKING_STATE_VIEWS; at: string }[]): TimelineEntryView[] =>
  timeline.map((entry, i) => ({
    id: `${i}-${entry.state}`,
    title: BOOKING_STATE_VIEWS[entry.state].label,
    time: formatDateTime(entry.at),
    isCurrent: i === timeline.length - 1,
  }));

/** Pins and line for a trip. Without a drop there is only the pickup. */
export function toTripMap(pickup: Place, drop?: Place): { markers: Marker[]; route: Point[] } {
  const point = ({ lat, lng }: Place): Point => ({ lat, lng });
  const start: Marker = { id: "pickup", kind: "pickup", label: pickup.label, ...point(pickup) };
  if (!drop) return { markers: [start], route: [] };
  return {
    markers: [start, { id: "drop", kind: "drop", label: drop.label, ...point(drop) }],
    route: [point(pickup), point(drop)],
  };
}

type Text = [title: string, message: string];

function toCabText(booking: CabBooking, driverName: string, status: CheckoutStatus): Text {
  const texts: Record<CabBookingState, Text> = {
    REQUESTED: ["Finding a driver", "We're asking drivers near your pickup place. This usually takes less than a minute."],
    SEARCHING_DRIVER: booking.timeline.some((entry) => entry.state === "DRIVER_ASSIGNED")
      ? ["Finding another driver", "Your driver had to cancel. We're looking for a new one. Your fare stays the same."]
      : ["Finding a driver", "We're asking drivers near your pickup place. This usually takes less than a minute."],
    DRIVER_ASSIGNED: ["Your driver is on the way", `Wait for ${driverName} at ${booking.pickup.label}.`],
    DRIVER_ARRIVED: ["Your driver is here", `Check the number plate, then tell ${driverName} your start code.`],
    IN_PROGRESS: ["You're on your way", `${driverName} is driving you to ${booking.drop.label}.`],
    COMPLETED:
      status === "PAID"
        ? ["Trip finished and paid", "Thank you for travelling with us."]
        : ["You've arrived", "Pay for your trip to get the receipt."],
    NO_DRIVER_FOUND: ["No driver is free right now", "You haven't paid anything. Try again in a few minutes, or choose another car type."],
    CANCELLED: ["This trip was cancelled", "You haven't paid anything."],
  };
  return texts[booking.state];
}

function toHourlyText(booking: HourlyBooking, driverName: string, status: CheckoutStatus, refunded?: string): Text {
  const { range, pickup, holdExpiresAt } = booking;
  const texts: Record<HourlyBookingState, Text> = {
    PENDING_PAYMENT:
      status === "PROCESSING"
        ? ["We're waiting for your payment", "Please don't pay again. This page updates by itself."]
        : ["Pay to confirm your booking", `We keep this car for you until ${formatTime(holdExpiresAt)}.`],
    CONFIRMED: [
      "Your booking is confirmed",
      `You get a driver before the start on ${formatDateTime(range.start)}. You'll see the driver and your start code in this booking.`,
    ],
    DRIVER_ASSIGNED: [
      "Your driver is ready",
      `Meet ${driverName} at ${pickup.label} on ${formatDateTime(range.start)}. Check the number plate, then share your start code.`,
    ],
    IN_PROGRESS: ["You're on your way", `${driverName} drives you until ${formatDateTime(range.end)}.`],
    COMPLETED: ["Your trip is finished", "Thank you for travelling with us."],
    EXPIRED: ["This booking has expired", "The time to pay ran out, or the car was just taken. You haven't paid anything."],
    CANCELLED: ["This booking was cancelled", refunded ? `You get ${refunded} back.` : "You haven't paid anything."],
  };
  return texts[booking.state];
}

/** What is going on, in simple words. Missing when the customer drives. */
export function toTripText({ booking, payment, driver }: BookingDetails): { title: string; message: string } | undefined {
  if (booking.mode === "SELF_DRIVE") return undefined;
  const status = toCheckoutStatus({ booking, payment });
  const name = driver?.name ?? "your driver";
  const refunded = payment?.refundedPaise ? formatRupees(paiseToRupees(payment.refundedPaise)) : undefined;
  const [title, message] = booking.mode === "CAB" ? toCabText(booking, name, status) : toHourlyText(booking, name, status, refunded);
  return { title, message };
}

const WAITING_FOR_CODE: ReadonlySet<BookingState> = new Set(["DRIVER_ASSIGNED", "DRIVER_ARRIVED"]);
const WITH_DRIVER: ReadonlySet<BookingState> = new Set([...WAITING_FOR_CODE, "IN_PROGRESS"]);

/** There is something to follow: a search, a driver or a drive. */
export const canFollow = ({ mode, state }: Booking): boolean =>
  mode === "CAB" ? isOpenCabState(state) : mode === "HOURLY" && WITH_DRIVER.has(state);

function toNext({ state }: CabBooking | HourlyBooking, isOpen: boolean, status: CheckoutStatus): TripView["next"] {
  if (state === "COMPLETED") return status === "PAID" ? "RECEIPT" : "PAY";
  if (state === "PENDING_PAYMENT") return status === "PROCESSING" ? undefined : "PAY";
  return isOpen ? undefined : "SEARCH_AGAIN";
}

/** null when the customer drives. */
export function toTripView(details: BookingDetails): TripView | null {
  const { booking, payment, driver, vehicle } = details;
  const text = toTripText(details);
  if (booking.mode === "SELF_DRIVE" || !text) return null;
  const { id, state, pickup, startCode } = booking;
  const drop = booking.mode === "CAB" ? booking.drop : undefined;
  const isOpen = canFollow(booking) || state === "PENDING_PAYMENT" || state === "CONFIRMED";
  return {
    id,
    state: BOOKING_STATE_VIEWS[state],
    ...text,
    isSearching: state === "REQUESTED" || state === "SEARCHING_DRIVER",
    isOpen,
    isLive: booking.mode === "CAB" ? isOpen : state === "IN_PROGRESS",
    hasCar: WITH_DRIVER.has(state),
    cancelNote: toCancelNote(details),
    startCode: WAITING_FOR_CODE.has(state) ? startCode : undefined,
    driver: driver && vehicle && { ...driver, car: vehicle.name, plate: vehicle.plate },
    total: formatRupees(paiseToRupees(booking.price.totalPaise)),
    mapLabel: drop ? `Trip from ${pickup.label} to ${drop.label}` : `Pickup at ${pickup.label}`,
    ...toTripMap(pickup, drop),
    timeline: toTimeline(booking.timeline),
    next: toNext(booking, isOpen, toCheckoutStatus({ booking, payment })),
    searchAgain: toSearchAgain(booking),
  };
}

export function toCarView({ position, route, etaMinutes }: TripLocation): LiveCarView {
  return {
    marker: { id: "car", kind: "car", label: "Your car", ...position },
    route,
    eta: etaMinutes > 0 ? `Arrives in about ${etaMinutes} min` : undefined,
  };
}
