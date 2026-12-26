import type { BookingDetails, Payment } from "@car-rentals/contracts";
import type { BookingGateway, PaymentGateway } from "../gateways";
import { toCheckoutStatus, type CheckoutStatus } from "../mappers/checkout";
import { toFacts, type Fact } from "../mappers/facts";
import { formatRupees, paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import { MODE_LABELS } from "../mappers/state";

export type CheckoutView = {
  bookingId: string;
  status: CheckoutStatus;
  modeLabel: string;
  facts: Fact[];
  price: PriceView;
  /** e.g. "₹95". */
  total: string;
};

function toCheckoutView(details: BookingDetails): CheckoutView {
  const { booking } = details;
  return {
    bookingId: booking.id,
    status: toCheckoutStatus(details),
    modeLabel: MODE_LABELS[booking.mode],
    facts: toFacts(details),
    price: toPriceView(booking.price),
    total: formatRupees(paiseToRupees(booking.price.totalPaise)),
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
      const { payment } = await bookings.getBooking(bookingId);
      if (!canStart(payment)) return;
      await payments.pay(bookingId, `pay-${bookingId}-after-${payment?.id ?? "none"}`);
    },
  };
}
export type PaymentService = ReturnType<typeof createPaymentService>;
