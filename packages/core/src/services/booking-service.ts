import type { BookingDetails, BookingListQuery, VehicleType } from "@car-rentals/contracts";
import type { RatingForm } from "../forms/rating";
import type { BookingGateway, FleetGateway, PaymentGateway } from "../gateways";
import { toBookingSummaryView, type BookingSummaryView } from "../mappers/booking-list";
import { toCarRecords, type CarRecordView } from "../mappers/car-record";
import { toCancelNote } from "../mappers/cancel";
import { toCharge, toCheckoutStatus, type CheckoutStatus } from "../mappers/checkout";
import { formatRange } from "../mappers/date";
import { toDepositView, type DepositView } from "../mappers/deposit";
import { toExtendOptions, type ExtendOption } from "../mappers/extend";
import { toFacts, type Fact } from "../mappers/facts";
import { toCurrentPrice, toPriceNote } from "../mappers/final-bill";
import { formatPaise, paiseToRupees } from "../mappers/money";
import { toPaymentView, type PaymentView } from "../mappers/payment";
import { toPriceView, type PriceView } from "../mappers/price";
import {
  BOOKING_STATE_VIEWS,
  MODE_LABELS,
  type StateView,
} from "../mappers/state";
import { canFollow, toTimeline, toTripText, type TimelineEntryView } from "../mappers/trip";
import { findCarType, loadCarTypes } from "./car-type";

export type BookingDetailsView = BookingActionsView & {
  id: string;
  modeLabel: string;
  /** For the drawing. */
  carType?: VehicleType;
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
  /** How a self-drive car looked when it changed hands. */
  carRecords: CarRecordView[];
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

export function toBookingDetailsView(details: BookingDetails, carType?: VehicleType): BookingDetailsView {
  const { booking, payment, extraPayment, deposit, driver, rating } = details;
  return {
    id: booking.id,
    modeLabel: MODE_LABELS[booking.mode],
    carType,
    state: BOOKING_STATE_VIEWS[booking.state],
    when: formatRange(booking.range),
    total: paiseToRupees(toCurrentPrice(booking).totalPaise),
    message: toTripText(details).message,
    // `when` already holds the dates.
    facts: toFacts(details).filter(({ label }) => label !== "When"),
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
    carRecords: booking.mode === "SELF_DRIVE" ? toCarRecords(booking) : [],
  };
}

export function createBookingService(gateway: BookingGateway, payments: PaymentGateway, fleet: FleetGateway) {
  const toView = async (details: BookingDetails) => toBookingDetailsView(details, await findCarType(details.booking, fleet));
  return {
    async list(query: BookingListQuery = {}): Promise<BookingSummaryView[]> {
      const [bookings, records, centres, carTypeOf] = await Promise.all([
        gateway.listBookings(query),
        payments.listPayments(),
        fleet.listCentres(),
        loadCarTypes(fleet),
      ]);
      const byId = new Map(records.map(({ payment }) => [payment.id, payment]));
      const find = (id?: string) => (id === undefined ? undefined : byId.get(id));
      return bookings.map((booking) => {
        const extraPayment = booking.mode === "HOURLY" ? find(booking.extraPaymentId) : undefined;
        return toBookingSummaryView(booking, toCheckoutStatus({ booking, payment: find(booking.paymentId), extraPayment }), centres, carTypeOf(booking));
      });
    },
    async get(bookingId: string): Promise<BookingDetailsView> {
      return toView(await gateway.getBooking(bookingId));
    },
    // A booking is cancelled or rated once, so the keys come from the booking.
    async cancel(bookingId: string): Promise<BookingDetailsView> {
      return toView(await gateway.cancelBooking(bookingId, `cancel-${bookingId}`));
    },
    async rate(bookingId: string, { stars, comment }: RatingForm): Promise<BookingDetailsView> {
      return toView(await gateway.rateTrip(bookingId, { stars, comment: comment || undefined }, `rate-${bookingId}`));
    },
  };
}
export type BookingService = ReturnType<typeof createBookingService>;
