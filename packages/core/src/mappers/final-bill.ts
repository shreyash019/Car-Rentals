import type { Booking, BookingDetails, BookingState, FinalBill, Price } from "@car-rentals/contracts";
import { toCheckoutStatus } from "./checkout";
import { toDepositNote } from "./deposit";
import { formatMinutes, toLengthLabel } from "./length";
import { formatPaise } from "./money";

/** What the booking costs as far as we know now: the final bill, or else the agreed price. */
export const toCurrentPrice = (booking: Booking): Price =>
  (booking.mode === "HOURLY" ? booking.finalBill?.price : undefined) ?? booking.price;

/** e.g. "4 h 50 min, charged as 5 hours". */
export function toUsedTime({ usedMinutes, price }: FinalBill): string {
  const charged = (price.lines.find((l) => l.code === "TIME")?.quantity ?? 0) * 60;
  const used = formatMinutes(usedMinutes);
  return charged === usedMinutes ? used : `${used}, charged as ${toLengthLabel(charged)}`;
}

const DIFFERENCE = "After the trip you pay the difference or get it back.";

/** The customer can still return the car on time. */
const DEPOSIT_OPEN: ReadonlySet<BookingState> = new Set(["PENDING_PAYMENT", "CONFIRMED", "READY_FOR_PICKUP", "PICKED_UP"]);

/** Why the total isn't what the customer pays in the end. */
export function toPriceNote(details: Pick<BookingDetails, "booking" | "payment" | "extraPayment" | "deposit">): string | undefined {
  const { booking, payment, deposit } = details;
  if (booking.mode === "SELF_DRIVE") {
    return deposit && DEPOSIT_OPEN.has(booking.state) ? toDepositNote(deposit.amountPaise, deposit.deductionPaise, booking.returnFees) : undefined;
  }
  if (booking.mode !== "HOURLY" || booking.state === "CANCELLED" || booking.state === "EXPIRED") return undefined;
  if (!booking.finalBill) {
    const isPaid = payment?.state === "SUCCEEDED";
    return isPaid ? `This is an estimate. You paid ${formatPaise(payment.amountPaise)}. ${DIFFERENCE}` : `This is an estimate. ${DIFFERENCE}`;
  }
  const { paidPaise, differencePaise } = booking.finalBill;
  if (differencePaise === 0) return undefined;
  const paid = `You paid ${formatPaise(paidPaise)} before the trip`;
  if (differencePaise < 0) return `${paid}, so you get ${formatPaise(-differencePaise)} back.`;
  const rest = formatPaise(differencePaise);
  return toCheckoutStatus(details) === "PAID" ? `${paid} and ${rest} after it.` : `${paid}, so ${rest} is still open.`;
}
