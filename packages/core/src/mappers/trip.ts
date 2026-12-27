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
import { isOpenCabState, toCharge, toCheckoutStatus, type CheckoutStatus } from "./checkout";
import { formatDateTime, formatTime } from "./date";
import { toExtendOptions, type ExtendOption } from "./extend";
import { formatPaise } from "./money";
import { toSearchAgain, type SearchAgain } from "./search-again";
import { toSelfDriveText } from "./self-drive";
import { BOOKING_STATE_VIEWS, type StateView } from "./state";

type Marker = Point & { id: string; label: string; kind: "pickup" | "drop" };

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
  /** Empty when the trip can't be extended. */
  extendOptions: ExtendOption[];
  /** Only while the driver needs it. */
  startCode?: string;
  driver?: { name: string; phone: string; rating: number; car: string; plate: string };
  /** What is paid now, e.g. "₹95". */
  toPay: string;
  /** e.g. "Trip from Station to Airport". */
  mapLabel: string;
  markers: Marker[];
  route: Point[];
  timeline: TimelineEntryView[];
  /** What the customer can do now. */
  next?: "PAY" | "SEE_PAYMENT" | "RECEIPT" | "SEARCH_AGAIN";
  searchAgain: SearchAgain;
};

/** `isApproximate`: the route is a straight line, because the roads aren't known. */
export type LiveCarView = { marker: Point & { label: string }; route: Point[]; isApproximate: boolean; eta?: string };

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
const WAITING_FOR_PAYMENT = "We're waiting for the result of your payment. Please don't pay again.";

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
        : ["You've arrived", status === "PROCESSING" ? WAITING_FOR_PAYMENT : "Pay for your trip to get the receipt."],
    NO_DRIVER_FOUND: ["No driver is free right now", "You haven't paid anything. Try again in a few minutes, or choose another car type."],
    CANCELLED: ["This trip was cancelled", "You haven't paid anything."],
  };
  return texts[booking.state];
}

function toFinishedText({ finalBill }: HourlyBooking, status: CheckoutStatus): string {
  const differencePaise = finalBill?.differencePaise ?? 0;
  if (differencePaise < 0) return `You used less than you paid for, so you get ${formatPaise(-differencePaise)} back.`;
  if (status === "PAID") return "Thank you for travelling with us.";
  if (status === "PROCESSING") return WAITING_FOR_PAYMENT;
  return `${formatPaise(differencePaise)} is still open. Pay it to get the receipt.`;
}

function toHourlyText(booking: HourlyBooking, driverName: string, status: CheckoutStatus, refunded?: string): Text {
  const { range, pickup, holdExpiresAt, cancelReason } = booking;
  const texts: Record<HourlyBookingState, Text> = {
    PENDING_PAYMENT:
      status === "PROCESSING"
        ? ["We're waiting for your payment", "Please don't pay again. This page updates by itself."]
        : ["Pay to confirm your booking", `We keep this car for you until ${formatTime(holdExpiresAt)}.`],
    CONFIRMED: [
      "Your booking is confirmed",
      `You get a driver before the start on ${formatDateTime(range.start)}, and you'll see them here. If nobody is free, you get all your money back.`,
    ],
    DRIVER_ASSIGNED: [
      "Your driver is ready",
      `Meet ${driverName} at ${pickup.label} on ${formatDateTime(range.start)}. Check the number plate, then share your start code.`,
    ],
    IN_PROGRESS: ["You're on your way", `${driverName} drives you until ${formatDateTime(range.end)}.`],
    COMPLETED: ["Your trip is finished", toFinishedText(booking, status)],
    EXPIRED: ["This booking has expired", "The time to pay ran out, or the car was just taken. You haven't paid anything."],
    CANCELLED:
      cancelReason === "NO_DRIVER"
        ? ["We couldn't find a driver", `Sorry, no driver was free for this trip. We cancelled the booking, and you get ${refunded ?? "everything"} back.`]
        : ["This booking was cancelled", refunded ? `You get ${refunded} back.` : "You haven't paid anything."],
  };
  return texts[booking.state];
}

/** What is going on, in simple words. */
export function toTripText(details: BookingDetails): { title: string; message: string } {
  const text = toStateText(details);
  const { state, cancelNote } = details.booking;
  // Written by an admin or centre staff, so it may end without a full stop.
  if (state === "CANCELLED" && cancelNote) return { title: "We cancelled this booking", message: `${cancelNote.replace(/\.$/, "")}. ${text.message}` };
  return text;
}

function toStateText(details: BookingDetails): { title: string; message: string } {
  const { booking, payment, driver } = details;
  if (booking.mode === "SELF_DRIVE") return toSelfDriveText(booking, details);
  const status = toCheckoutStatus(details);
  const name = driver?.name ?? "your driver";
  const refunded = payment?.refundedPaise ? formatPaise(payment.refundedPaise) : undefined;
  const [title, message] = booking.mode === "CAB" ? toCabText(booking, name, status) : toHourlyText(booking, name, status, refunded);
  return { title, message };
}

const WAITING_FOR_CODE: ReadonlySet<BookingState> = new Set(["DRIVER_ASSIGNED", "DRIVER_ARRIVED"]);
const WITH_DRIVER: ReadonlySet<BookingState> = new Set([...WAITING_FOR_CODE, "IN_PROGRESS"]);

/** There is something to follow: a search, a driver or a drive. */
export const canFollow = ({ mode, state }: Booking): boolean =>
  mode === "CAB" ? isOpenCabState(state) : mode === "HOURLY" && WITH_DRIVER.has(state);

function toNext({ state }: CabBooking | HourlyBooking, isOpen: boolean, status: CheckoutStatus): TripView["next"] {
  if (state === "COMPLETED") return status === "PAID" ? "RECEIPT" : status === "PROCESSING" ? "SEE_PAYMENT" : "PAY";
  if (state === "PENDING_PAYMENT") return status === "PROCESSING" ? undefined : "PAY";
  return isOpen ? undefined : "SEARCH_AGAIN";
}

/** null when the customer drives. */
export function toTripView(details: BookingDetails): TripView | null {
  const { booking, driver, vehicle } = details;
  if (booking.mode === "SELF_DRIVE") return null;
  const { id, state, pickup, startCode } = booking;
  const drop = booking.mode === "CAB" ? booking.drop : undefined;
  const isOpen = canFollow(booking) || state === "PENDING_PAYMENT" || state === "CONFIRMED";
  return {
    id,
    state: BOOKING_STATE_VIEWS[state],
    ...toTripText(details),
    isSearching: state === "REQUESTED" || state === "SEARCHING_DRIVER",
    isOpen,
    isLive: booking.mode === "CAB" ? isOpen : state === "IN_PROGRESS",
    hasCar: WITH_DRIVER.has(state),
    cancelNote: toCancelNote(details),
    extendOptions: toExtendOptions(booking),
    startCode: WAITING_FOR_CODE.has(state) ? startCode : undefined,
    driver: driver && vehicle && { ...driver, car: vehicle.name, plate: vehicle.plate },
    toPay: formatPaise(toCharge(details).amountPaise),
    mapLabel: drop ? `Trip from ${pickup.label} to ${drop.label}` : `Pickup at ${pickup.label}`,
    ...toTripMap(pickup, drop),
    timeline: toTimeline(booking.timeline),
    next: toNext(booking, isOpen, toCheckoutStatus(details)),
    searchAgain: toSearchAgain(booking),
  };
}

export function toLiveCarView({ position, route, isApproximate, etaMinutes }: TripLocation): LiveCarView {
  return {
    marker: { label: "Your car", ...position },
    route,
    isApproximate,
    eta: etaMinutes > 0 ? `Arrives in about ${etaMinutes} min` : undefined,
  };
}
