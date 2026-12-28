import type { Booking, Centre, PartnerBooking, RentalMode, VehicleType } from "@car-rentals/contracts";
import type { BookingFilters, BookingTab } from "../forms/bookings";
import type { CheckoutStatus } from "./checkout";
import { formatDateTime, formatRange } from "./date";
import { toReturnFeesNote } from "./deposit";
import { toCurrentPrice } from "./final-bill";
import { paiseToRupees } from "./money";
import { toPage, type PageView } from "./page";
import { BOOKING_STATE_VIEWS, MODE_LABELS, type StateView } from "./state";

export type BookingSummaryView = {
  id: string;
  mode: RentalMode;
  modeLabel: string;
  /** For the drawing. */
  carType?: VehicleType;
  state: StateView;
  when: string;
  /** e.g. "Station → Tech Park". */
  where: string;
  /** Rupees. */
  total: number;
  /** The customer can pay now. */
  canPay: boolean;
  /** The trip is over, but not everything is paid. */
  needsPayment: boolean;
  /** The car should be back already. Says since when, and what it costs. */
  lateNote?: string;
  tab: BookingTab;
  /** For sorting. */
  startsAt: string;
};

export function toTab({ mode, state }: Pick<Booking, "mode" | "state">, needsPayment = false): BookingTab {
  switch (state) {
    case "PENDING_PAYMENT":
    case "CONFIRMED":
    case "READY_FOR_PICKUP":
      return "upcoming";
    case "DRIVER_ASSIGNED":
      // A cab driver comes at once. An hourly one waits for the start time.
      return mode === "CAB" ? "active" : "upcoming";
    case "COMPLETED":
      return needsPayment ? "active" : "past";
    case "NO_DRIVER_FOUND":
    case "EXPIRED":
    case "CANCELLED":
    case "NO_SHOW":
      return "past";
    default:
      return "active";
  }
}

export function toWhere(booking: Booking | PartnerBooking, centres: Centre[]): string {
  if (booking.mode === "CAB") return `${booking.pickup.label} → ${booking.drop.label}`;
  if (booking.mode === "HOURLY") return `From ${booking.pickup.label}`;
  return centres.find((c) => c.id === booking.centreId)?.name ?? "";
}

const toLateNote = (booking: Booking) =>
  booking.mode === "SELF_DRIVE" && booking.state === "OVERDUE"
    ? `It should have been back by ${formatDateTime(booking.range.end)}. ${toReturnFeesNote({ ...booking.returnFees, fuelPerEighthPaise: 0 })}`.trim()
    : undefined;

export function toBookingSummaryView(booking: Booking, checkout: CheckoutStatus, centres: Centre[], carType?: VehicleType): BookingSummaryView {
  const canPay = checkout === "READY" || checkout === "FAILED";
  const needsPayment = booking.state === "COMPLETED" && canPay;
  return {
    id: booking.id,
    mode: booking.mode,
    modeLabel: MODE_LABELS[booking.mode],
    carType,
    state: BOOKING_STATE_VIEWS[booking.state],
    when: formatRange(booking.range),
    where: toWhere(booking, centres),
    total: paiseToRupees(toCurrentPrice(booking).totalPaise),
    canPay,
    needsPayment,
    lateNote: toLateNote(booking),
    tab: toTab(booking, needsPayment),
    startsAt: booking.range.start,
  };
}

export const BOOKING_MODE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All bookings" },
  ...Object.entries(MODE_LABELS).map(([value, label]) => ({ value, label })),
];

const TABS: { value: BookingTab; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
];
const PAGE_SIZE = 6;

export type BookingPageView<T> = PageView<T> & { tabs: { value: BookingTab; label: string }[] };

type Listed = Pick<BookingSummaryView, "mode" | "tab" | "startsAt">;

/** The chosen part of the list. What comes next is first, and what is over starts with the newest. */
export function toBookingPage<T extends Listed>(bookings: T[], { tab, mode, page }: BookingFilters): BookingPageView<T> {
  const matching = bookings.filter((b) => !mode || b.mode === mode);
  const direction = tab === "past" ? -1 : 1;
  const chosen = matching.filter((b) => b.tab === tab).sort((a, b) => direction * a.startsAt.localeCompare(b.startsAt));
  return {
    ...toPage(chosen, page, PAGE_SIZE),
    tabs: TABS.map(({ value, label }) => ({ value, label: `${label} (${matching.filter((b) => b.tab === value).length})` })),
  };
}
