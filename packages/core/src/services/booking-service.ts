import type { Booking, BookingDetails, BookingListQuery } from "@car-rentals/contracts";
import type { BookingGateway } from "../gateways";
import { formatDateTime, formatRange } from "../mappers/date";
import { paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import {
  BOOKING_STATE_VIEWS,
  DEPOSIT_STATE_VIEWS,
  MODE_LABELS,
  PAYMENT_STATE_VIEWS,
  type StateView,
} from "../mappers/state";

export type BookingSummaryView = {
  id: string;
  modeLabel: string;
  state: StateView;
  when: string;
  /** Rupees. */
  total: number;
};

export type BookingDetailsView = BookingSummaryView & {
  price: PriceView;
  timeline: { id: string; title: string; time: string; isCurrent: boolean }[];
  payment?: { state: StateView; amount: number; refunded: number };
  deposit?: { state: StateView; amount: number; deduction: number; extraCharges: number; refunded: number };
};

export function toBookingSummaryView(booking: Booking): BookingSummaryView {
  return {
    id: booking.id,
    modeLabel: MODE_LABELS[booking.mode],
    state: BOOKING_STATE_VIEWS[booking.state],
    when: formatRange(booking.range),
    total: paiseToRupees(booking.price.totalPaise),
  };
}

export function toBookingDetailsView({ booking, payment, deposit }: BookingDetails): BookingDetailsView {
  return {
    ...toBookingSummaryView(booking),
    price: toPriceView(booking.price),
    timeline: booking.timeline.map((entry, i) => ({
      id: `${i}-${entry.state}`,
      title: BOOKING_STATE_VIEWS[entry.state].label,
      time: formatDateTime(entry.at),
      isCurrent: i === booking.timeline.length - 1,
    })),
    payment: payment && {
      state: PAYMENT_STATE_VIEWS[payment.state],
      amount: paiseToRupees(payment.amountPaise),
      refunded: paiseToRupees(payment.refundedPaise),
    },
    deposit: deposit && {
      state: DEPOSIT_STATE_VIEWS[deposit.state],
      amount: paiseToRupees(deposit.amountPaise),
      deduction: paiseToRupees(deposit.deductionPaise),
      extraCharges: paiseToRupees(deposit.extraChargesPaise),
      refunded: paiseToRupees(deposit.refundedPaise),
    },
  };
}

export function createBookingService(gateway: BookingGateway) {
  return {
    async list(query: BookingListQuery = {}): Promise<BookingSummaryView[]> {
      return (await gateway.listBookings(query)).map(toBookingSummaryView);
    },
    async get(bookingId: string): Promise<BookingDetailsView> {
      return toBookingDetailsView(await gateway.getBooking(bookingId));
    },
    async cancel(bookingId: string, idempotencyKey: string): Promise<BookingDetailsView> {
      return toBookingDetailsView(await gateway.cancelBooking(bookingId, idempotencyKey));
    },
  };
}
export type BookingService = ReturnType<typeof createBookingService>;
