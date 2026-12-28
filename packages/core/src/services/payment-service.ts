import type { BookingDetails, Payment, PaymentRecord, VehicleType } from "@car-rentals/contracts";
import type { BookingGateway, FleetGateway, PaymentGateway } from "../gateways";
import { toCharge, toCheckoutStatus, type CheckoutStatus, type PaymentStage } from "../mappers/checkout";
import { formatDateTime, formatRange, formatTime } from "../mappers/date";
import { toFacts, type Fact } from "../mappers/facts";
import { toCurrentPrice, toPriceNote } from "../mappers/final-bill";
import { formatPaise, paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import { toSearchAgain, type SearchAgain } from "../mappers/search-again";
import { DEPOSIT_STATE_VIEWS, MODE_LABELS, PAYMENT_STATE_VIEWS, type StateView } from "../mappers/state";
import { findCarType } from "./car-type";

export type CheckoutView = {
  bookingId: string;
  status: CheckoutStatus;
  stage: PaymentStage;
  modeLabel: string;
  /** For the drawing. */
  carType?: VehicleType;
  facts: Fact[];
  /** The total is what is paid now. */
  price: PriceView;
  totalLabel?: string;
  /** Why the price can still change. */
  priceNote?: string;
  /** What is paid now, e.g. "₹95". */
  total: string;
  /** e.g. "10:42 am". The car is kept until then. Missing when nothing is kept. */
  payBy?: string;
  /** For when the car couldn't be kept. */
  searchAgain: SearchAgain;
};

/** After an hourly trip: the final price, minus what was already paid. */
function toDifferencePrice(price: PriceView, differencePaise: number): PriceView {
  const total = paiseToRupees(differencePaise);
  return { lines: [...price.lines, { id: "PAID", label: "Already paid", amount: total - price.total }], total };
}

function toCheckoutView(details: BookingDetails, carType?: VehicleType): CheckoutView {
  const { booking } = details;
  const status = toCheckoutStatus(details);
  const { stage, amountPaise } = toCharge(details);
  const isDifference = stage === "DIFFERENCE";
  const price = toPriceView(toCurrentPrice(booking));
  const isKept = booking.mode !== "CAB" && (status === "READY" || status === "FAILED") && !isDifference;
  return {
    bookingId: booking.id,
    status,
    stage,
    modeLabel: MODE_LABELS[booking.mode],
    carType,
    facts: toFacts(details),
    price: isDifference ? toDifferencePrice(price, amountPaise) : price,
    totalLabel: isDifference ? "Still to pay" : undefined,
    priceNote: isDifference ? undefined : toPriceNote(details),
    total: formatPaise(amountPaise),
    payBy: isKept ? formatTime(booking.holdExpiresAt) : undefined,
    searchAgain: toSearchAgain(booking),
  };
}

export type PaymentRecordView = {
  id: string;
  bookingId: string;
  modeLabel: string;
  when: string;
  /** When it was paid. */
  time: string;
  /** Rupees. */
  amount: number;
  state: StateView;
  /** e.g. "₹4,900 went back to you." */
  refundNote?: string;
  deposit?: { amount: number; state: StateView };
};

function toPaymentRecordView({ payment, mode, range, deposit }: PaymentRecord): PaymentRecordView {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    modeLabel: MODE_LABELS[mode],
    when: formatRange(range),
    time: formatDateTime(payment.createdAt),
    amount: paiseToRupees(payment.amountPaise),
    state: PAYMENT_STATE_VIEWS[payment.state],
    refundNote: payment.refundedPaise > 0 ? `${formatPaise(payment.refundedPaise)} went back to you.` : undefined,
    // A deposit is taken only when the payment worked.
    deposit: deposit && deposit.state !== "NOT_PAID" ? { amount: paiseToRupees(deposit.amountPaise), state: DEPOSIT_STATE_VIEWS[deposit.state] } : undefined,
  };
}

/** No attempt yet, or the last one failed. */
const canStart = (payment: Payment | undefined) => payment === undefined || payment.state === "FAILED";

export function createPaymentService(bookings: BookingGateway, payments: PaymentGateway, fleet: FleetGateway) {
  return {
    /** Newest first. */
    async list(): Promise<PaymentRecordView[]> {
      return (await payments.listPayments()).map(toPaymentRecordView);
    },
    async getCheckout(bookingId: string): Promise<CheckoutView> {
      const details = await bookings.getBooking(bookingId);
      return toCheckoutView(details, await findCarType(details.booking, fleet));
    },
    /**
     * Pays once per attempt. The key belongs to the last failed attempt, so sending the same attempt again
     * never takes money twice, and only a failed payment allows a new one.
     */
    async pay(bookingId: string): Promise<void> {
      const { stage, payment } = toCharge(await bookings.getBooking(bookingId));
      if (!canStart(payment)) return;
      const what = stage === "DIFFERENCE" ? "pay-difference" : "pay";
      await payments.pay(bookingId, `${what}-${bookingId}-after-${payment?.id ?? "none"}`);
    },
  };
}
export type PaymentService = ReturnType<typeof createPaymentService>;
