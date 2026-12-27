import type { Booking, BookingDetails, Payment, RentalMode } from "@car-rentals/contracts";
import type { HourlySearchForm } from "../forms/search";
import type { BookingGateway, PaymentGateway } from "../gateways";
import { toCheckoutStatus, type CheckoutStatus } from "../mappers/checkout";
import { formatTime, utcToLocal } from "../mappers/date";
import { toFacts, type Fact } from "../mappers/facts";
import { formatRupees, paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import { MODE_LABELS } from "../mappers/state";

export type CheckoutView = {
  bookingId: string;
  status: CheckoutStatus;
  mode: RentalMode;
  modeLabel: string;
  facts: Fact[];
  price: PriceView;
  /** e.g. "₹95". */
  total: string;
  /** e.g. "10:42 am". The car is kept until then. Missing when nothing is kept. */
  payBy?: string;
  /** The same search again, for when the car couldn't be kept. */
  searchAgain?: HourlySearchForm;
};

const MINUTE_MS = 60_000;

function toSearchAgain(booking: Booking): HourlySearchForm | undefined {
  if (booking.mode !== "HOURLY") return undefined;
  const { pickup, range, expectedKm } = booking;
  return {
    pickup: pickup.id ?? "",
    start: utcToLocal(range.start),
    minutes: String((Date.parse(range.end) - Date.parse(range.start)) / MINUTE_MS),
    km: String(expectedKm),
  };
}

function toCheckoutView(details: BookingDetails): CheckoutView {
  const { booking } = details;
  const status = toCheckoutStatus(details);
  const isKept = booking.mode !== "CAB" && (status === "READY" || status === "FAILED");
  return {
    bookingId: booking.id,
    status,
    mode: booking.mode,
    modeLabel: MODE_LABELS[booking.mode],
    facts: toFacts(details),
    price: toPriceView(booking.price),
    total: formatRupees(paiseToRupees(booking.price.totalPaise)),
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
      const { payment } = await bookings.getBooking(bookingId);
      if (!canStart(payment)) return;
      await payments.pay(bookingId, `pay-${bookingId}-after-${payment?.id ?? "none"}`);
    },
  };
}
export type PaymentService = ReturnType<typeof createPaymentService>;
