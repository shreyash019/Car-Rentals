import type { BookingDetails, BookingListQuery, Payment } from "@car-rentals/contracts";
import type { RatingForm } from "../forms/rating";
import type { BookingGateway, FleetGateway, PaymentGateway } from "../gateways";
import { toBookingSummaryView, type BookingSummaryView } from "../mappers/booking-list";
import { toCancelNote } from "../mappers/cancel";
import { toCharge, toCheckoutStatus, type CheckoutStatus } from "../mappers/checkout";
import { formatDateTime, formatRange } from "../mappers/date";
import { toDepositView, type DepositView } from "../mappers/deposit";
import { toExtendOptions, type ExtendOption } from "../mappers/extend";
import { toFacts, type Fact } from "../mappers/facts";
import { toCurrentPrice, toPriceNote } from "../mappers/final-bill";
import { formatPaise, paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import {
  BOOKING_STATE_VIEWS,
  MODE_LABELS,
  PAYMENT_STATE_VIEWS,
  type StateView,
} from "../mappers/state";
import { canFollow, toTimeline, toTripText, type TimelineEntryView } from "../mappers/trip";

export type PaymentView = { id: string; label: string; state: StateView; amount: number; refunded: number; time: string };

export type BookingDetailsView = BookingActionsView & {
  id: string;
  modeLabel: string;
  state: StateView;
  when: string;
  /** Rupees. */
  total: number;
  /** What happens next. */
  message: string;
  facts: Fact[];
  price: PriceView;
  /** Why the total isn't what was paid. */
  priceNote?: string;
  timeline: TimelineEntryView[];
  payment?: PaymentView;
  /** For the difference after an hourly trip. */
  extraPayment?: PaymentView;
  deposit?: DepositView;
};

/** What the customer can do with a booking. */
export type BookingActionsView = {
  checkout: CheckoutStatus;
  /** What is paid now, e.g. "₹95". */
  toPay: string;
  canFollow: boolean;
  /** What happens to the money. Missing when the booking can't be cancelled. */
  cancelNote?: string;
  /** Empty when the booking can't be extended. */
  extendOptions: ExtendOption[];
  canRate: boolean;
  driverName?: string;
  rating?: { stars: number; comment?: string };
};

const toPaymentView = ({ id, createdAt, state, amountPaise, refundedPaise }: Payment, label: string): PaymentView => ({
  id,
  label,
  time: formatDateTime(createdAt),
  state: PAYMENT_STATE_VIEWS[state],
  amount: paiseToRupees(amountPaise),
  refunded: paiseToRupees(refundedPaise),
});

export function toBookingDetailsView(details: BookingDetails): BookingDetailsView {
  const { booking, payment, extraPayment, deposit, driver, rating } = details;
  return {
    id: booking.id,
    modeLabel: MODE_LABELS[booking.mode],
    state: BOOKING_STATE_VIEWS[booking.state],
    when: formatRange(booking.range),
    total: paiseToRupees(toCurrentPrice(booking).totalPaise),
    message: toTripText(details).message,
    facts: toFacts(details),
    checkout: toCheckoutStatus(details),
    toPay: formatPaise(toCharge(details).amountPaise),
    canFollow: canFollow(booking),
    cancelNote: toCancelNote(details),
    extendOptions: toExtendOptions(booking),
    canRate: booking.state === "COMPLETED" && driver !== undefined && rating === undefined,
    driverName: driver?.name,
    rating: rating && { stars: rating.stars, comment: rating.comment },
    price: toPriceView(toCurrentPrice(booking)),
    priceNote: toPriceNote(details),
    timeline: toTimeline(booking.timeline),
    payment: payment && toPaymentView(payment, toCharge(details).stage === "DIFFERENCE" ? "Payment before the trip" : "Payment"),
    extraPayment: extraPayment && toPaymentView(extraPayment, "Payment after the trip"),
    deposit: deposit && toDepositView(deposit, booking.state),
  };
}

export function createBookingService(gateway: BookingGateway, payments: PaymentGateway, fleet: FleetGateway) {
  return {
    async list(query: BookingListQuery = {}): Promise<BookingSummaryView[]> {
      const [bookings, records, centres] = await Promise.all([gateway.listBookings(query), payments.listPayments(), fleet.listCentres()]);
      const byId = new Map(records.map(({ payment }) => [payment.id, payment]));
      const find = (id?: string) => (id === undefined ? undefined : byId.get(id));
      return bookings.map((booking) => {
        const extraPayment = booking.mode === "HOURLY" ? find(booking.extraPaymentId) : undefined;
        return toBookingSummaryView(booking, toCheckoutStatus({ booking, payment: find(booking.paymentId), extraPayment }), centres);
      });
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
