import type { AdminBooking, AdminBookingDetails, AdminDeposit, AdminPayment, Centre } from "@car-rentals/contracts";
import type { AdminBookingFilters } from "../forms/admin";
import { matches } from "./admin-list";
import { toBookingPage, toTab, toWhere, type BookingPageView, type BookingSummaryView } from "./booking-list";
import { toCarRecords, type CarRecordView } from "./car-record";
import { toRefundPaise } from "./cancel";
import { toCharge } from "./checkout";
import { formatDateTime, formatRange } from "./date";
import { toDepositView, type DepositView } from "./deposit";
import { toFacts, type Fact } from "./facts";
import { toCurrentPrice } from "./final-bill";
import { formatPaise, paiseToRupees } from "./money";
import { toPaymentView, type PaymentView } from "./payment";
import { toPriceView, type PriceView } from "./price";
import { BOOKING_STATE_VIEWS, DEPOSIT_STATE_VIEWS, MODE_LABELS, PAYMENT_STATE_VIEWS, type StateView } from "./state";
import { toTimeline, type TimelineEntryView } from "./trip";

export type AdminBookingRow = Pick<BookingSummaryView, "id" | "mode" | "modeLabel" | "state" | "when" | "where" | "tab" | "startsAt"> & {
  customer: string;
  isLate: boolean;
  search: string;
};

export function toAdminBookingRow({ booking, customer, vehicle, driverName }: AdminBooking, centres: Centre[]): AdminBookingRow {
  const where = toWhere(booking, centres);
  return {
    id: booking.id,
    mode: booking.mode,
    modeLabel: MODE_LABELS[booking.mode],
    state: BOOKING_STATE_VIEWS[booking.state],
    when: formatRange(booking.range),
    where,
    customer: customer.name,
    tab: toTab(booking),
    startsAt: booking.range.start,
    isLate: booking.state === "OVERDUE",
    search: [booking.id, customer.name, vehicle?.name, vehicle?.plate, driverName, where].filter(Boolean).join(" "),
  };
}

export const toAdminBookingPage = (rows: AdminBookingRow[], filters: AdminBookingFilters): BookingPageView<AdminBookingRow> =>
  toBookingPage(
    rows.filter((row) => matches(row.search, filters.q)),
    filters,
  );

export type AdminBookingDetailsView = {
  id: string;
  modeLabel: string;
  state: StateView;
  customer: { id: string; name: string; email: string; phone: string };
  partner?: { id: string; name: string };
  facts: Fact[];
  price: PriceView;
  timeline: TimelineEntryView[];
  payments: PaymentView[];
  deposit?: DepositView;
  /** How a self-drive car looked when it changed hands. */
  carRecords: CarRecordView[];
  /** Why an admin or centre staff cancelled it. */
  cancelNote?: string;
  /** What cancelling does with the money. Missing when it can't be cancelled. */
  refundNote?: string;
};

export function toAdminBookingDetailsView(details: AdminBookingDetails): AdminBookingDetailsView {
  const { booking, customer, partner, payment, extraPayment, deposit } = details;
  const refund = toRefundPaise(details);
  const depositView = deposit && toDepositView(deposit, booking.state);
  return {
    id: booking.id,
    modeLabel: MODE_LABELS[booking.mode],
    state: BOOKING_STATE_VIEWS[booking.state],
    customer,
    partner,
    facts: toFacts(details),
    price: toPriceView(toCurrentPrice(booking)),
    timeline: toTimeline(booking.timeline),
    payments: [
      ...(payment ? [toPaymentView(payment, toCharge(details).stage === "DIFFERENCE" ? "Payment before the trip" : "Payment")] : []),
      ...(extraPayment ? [toPaymentView(extraPayment, "Payment after the trip")] : []),
    ],
    deposit: depositView && { ...depositView, result: depositView.result && { ...depositView.result, totalLabel: "The customer gets back" } },
    carRecords: booking.mode === "SELF_DRIVE" ? toCarRecords(booking) : [],
    cancelNote: booking.cancelNote,
    refundNote: refund === undefined ? undefined : refund > 0 ? `The customer gets ${formatPaise(refund)} back.` : "The customer hasn't paid anything yet.",
  };
}

/** One line of a list with money. All amounts in rupees. */
export type AdminMoneyRow = { id: string; bookingId: string; customer: string; about: string; time: string; state: StateView; amount: number; refunded: number; groups: string[]; search: string };

export const toAdminPaymentRow = ({ payment, mode, customer }: AdminPayment): AdminMoneyRow => ({
  id: payment.id,
  bookingId: payment.bookingId,
  customer: customer.name,
  about: MODE_LABELS[mode],
  time: formatDateTime(payment.createdAt),
  state: PAYMENT_STATE_VIEWS[payment.state],
  amount: paiseToRupees(payment.amountPaise),
  refunded: paiseToRupees(payment.refundedPaise),
  groups: [payment.state],
  search: [customer.name, payment.bookingId, MODE_LABELS[mode]].join(" "),
});

export const toAdminDepositRow = ({ deposit, vehicle, customer }: AdminDeposit): AdminMoneyRow => ({
  id: deposit.id,
  bookingId: deposit.bookingId,
  customer: customer.name,
  about: `${vehicle.name}, ${vehicle.plate}`,
  time: formatDateTime(deposit.updatedAt),
  state: DEPOSIT_STATE_VIEWS[deposit.state],
  amount: paiseToRupees(deposit.amountPaise),
  refunded: paiseToRupees(deposit.refundedPaise),
  groups: [deposit.state],
  search: [customer.name, deposit.bookingId, vehicle.name, vehicle.plate].join(" "),
});

const toFilters = (all: string, views: Record<string, StateView>) => [{ value: "", label: all }, ...Object.entries(views).map(([value, { label }]) => ({ value, label }))];
export const PAYMENT_FILTERS = toFilters("All payments", PAYMENT_STATE_VIEWS);
export const DEPOSIT_FILTERS = toFilters("All deposits", DEPOSIT_STATE_VIEWS);
