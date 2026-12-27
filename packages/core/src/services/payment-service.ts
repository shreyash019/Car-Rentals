import type { BookingDetails, Payment } from "@car-rentals/contracts";
import type { BookingGateway, PaymentGateway } from "../gateways";
import { toCharge, toCheckoutStatus, type CheckoutStatus, type PaymentStage } from "../mappers/checkout";
import { formatTime } from "../mappers/date";
import { toFacts, type Fact } from "../mappers/facts";
import { toCurrentPrice, toPriceNote } from "../mappers/final-bill";
import { formatPaise, paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import { toSearchAgain, type SearchAgain } from "../mappers/search-again";
import { MODE_LABELS } from "../mappers/state";

export type CheckoutView = {
  bookingId: string;
  status: CheckoutStatus;
  stage: PaymentStage;
  modeLabel: string;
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

function toCheckoutView(details: BookingDetails): CheckoutView {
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
    facts: toFacts(details),
    price: isDifference ? toDifferencePrice(price, amountPaise) : price,
    totalLabel: isDifference ? "Still to pay" : undefined,
    priceNote: isDifference ? undefined : toPriceNote(details),
    total: formatPaise(amountPaise),
    payBy: isKept ? formatTime(booking.holdExpiresAt) : undefined,
    searchAgain: toSearchAgain(booking),
  };
}

/** No attempt yet, or the last one failed. */
const canStart = (payment: Payment | undefined) => payment === undefined || payment.state === "FAILED";

export function createPaymentService(bookings: BookingGateway, payments: PaymentGateway) {
  return {
    async getCheckout(bookingId: string): Promise<CheckoutView> {
      return toCheckoutView(await bookings.getBooking(bookingId));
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
