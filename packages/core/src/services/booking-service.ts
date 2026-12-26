import type { Booking, BookingDetails, BookingListQuery } from "@car-rentals/contracts";
import type { RatingForm } from "../forms/rating";
import type { BookingGateway } from "../gateways";
import { isOpenCabState, toCheckoutStatus, type CheckoutStatus } from "../mappers/checkout";
import { formatDateTime, formatRange } from "../mappers/date";
import { toFacts, type Fact } from "../mappers/facts";
import { paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import {
  BOOKING_STATE_VIEWS,
  DEPOSIT_STATE_VIEWS,
  MODE_LABELS,
  PAYMENT_STATE_VIEWS,
  type StateView,
} from "../mappers/state";
import { toTimeline, type TimelineEntryView } from "../mappers/trip";

export type BookingSummaryView = {
  id: string;
  modeLabel: string;
  state: StateView;
  when: string;
  /** Rupees. */
  total: number;
};

export type BookingDetailsView = BookingSummaryView & BookingActionsView & {
  facts: Fact[];
  price: PriceView;
  timeline: TimelineEntryView[];
  payment?: { id: string; state: StateView; amount: number; refunded: number; time: string };
  deposit?: { state: StateView; amount: number; deduction: number; extraCharges: number; refunded: number };
};

/** What the customer can do with a booking. */
export type BookingActionsView = {
  checkout: CheckoutStatus;
  canFollow: boolean;
  canRate: boolean;
  driverName?: string;
  rating?: { stars: number; comment?: string };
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

export function toBookingDetailsView(details: BookingDetails): BookingDetailsView {
  const { booking, payment, deposit, driver, rating } = details;
  return {
    ...toBookingSummaryView(booking),
    facts: toFacts(details),
    checkout: toCheckoutStatus(details),
    canFollow: booking.mode === "CAB" && isOpenCabState(booking.state),
    canRate: booking.state === "COMPLETED" && driver !== undefined && rating === undefined,
    driverName: driver?.name,
    rating: rating && { stars: rating.stars, comment: rating.comment },
    price: toPriceView(booking.price),
    timeline: toTimeline(booking.timeline),
    payment: payment && {
      id: payment.id,
      time: formatDateTime(payment.createdAt),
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
    // A booking is cancelled or rated once, so the keys come from the booking.
    async cancel(bookingId: string): Promise<BookingDetailsView> {
      return toBookingDetailsView(await gateway.cancelBooking(bookingId, `cancel-${bookingId}`));
    },
    async rate(bookingId: string, { stars, comment }: RatingForm): Promise<BookingDetailsView> {
      return toBookingDetailsView(await gateway.rateTrip(bookingId, { stars, comment: comment || undefined }, `rate-${bookingId}`));
    },
  };
}
export type BookingService = ReturnType<typeof createBookingService>;
