import type { Centre, PartnerBooking, PartnerBookingDetails, RentalMode } from "@car-rentals/contracts";
import type { BookingTab } from "../forms/bookings";
import { toTab, toWhere } from "./booking-list";
import { formatDateTime, formatRange } from "./date";
import { toEarningBreakdown } from "./earnings";
import type { Fact } from "./facts";
import { formatPaise } from "./money";
import type { PriceView } from "./price";
import { BOOKING_STATE_VIEWS, MODE_LABELS, type StateView } from "./state";
import { toTimeline, type TimelineEntryView } from "./trip";

export type PartnerBookingView = {
  id: string;
  mode: RentalMode;
  modeLabel: string;
  state: StateView;
  when: string;
  where: string;
  customer: string;
  car: string;
  driver?: string;
  tab: BookingTab;
  /** For sorting. */
  startsAt: string;
};

export function toPartnerBookingView(booking: PartnerBooking, centres: Centre[]): PartnerBookingView {
  return {
    id: booking.id,
    mode: booking.mode,
    modeLabel: MODE_LABELS[booking.mode],
    state: BOOKING_STATE_VIEWS[booking.state],
    when: formatRange(booking.range),
    where: toWhere(booking, centres),
    customer: booking.customerName,
    car: `${booking.vehicle.name}, ${booking.vehicle.plate}`,
    driver: booking.driver?.name,
    tab: toTab(booking),
    startsAt: booking.range.start,
  };
}

export type PartnerBookingDetailsView = PartnerBookingView & {
  facts: Fact[];
  timeline: TimelineEntryView[];
  /** What the partner gets. Missing when the booking earns nothing. */
  earning?: { breakdown: PriceView; label: string; note: string; driverNote?: string };
};

export function toPartnerBookingDetailsView({ booking, amounts, driverSharePaise, earnedAt }: PartnerBookingDetails, centres: Centre[]): PartnerBookingDetailsView {
  const view = toPartnerBookingView(booking, centres);
  return {
    ...view,
    facts: [
      { label: "Customer", value: view.customer },
      { label: "When", value: view.when },
      { label: booking.mode === "SELF_DRIVE" ? "Centre" : "Trip", value: view.where },
      { label: "Car", value: view.car },
      ...(booking.driver ? [{ label: "Driver", value: `${booking.driver.name}, ${booking.driver.phone}` }] : []),
    ],
    timeline: toTimeline(booking.timeline),
    earning: amounts && {
      breakdown: toEarningBreakdown(amounts),
      label: earnedAt ? "You earned" : "You will earn about",
      note: earnedAt
        ? `Earned on ${formatDateTime(earnedAt)}. It is part of the payout of that week.`
        : "This can still change. You earn it when the booking is finished and everything is paid.",
      driverNote: driverSharePaise === undefined ? undefined : `${formatPaise(driverSharePaise)} of it goes to the driver. You pay it yourself.`,
    },
  };
}
