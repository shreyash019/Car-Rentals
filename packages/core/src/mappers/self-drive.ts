import type { BookingDetails, SelfDriveBooking, SelfDriveBookingState } from "@car-rentals/contracts";
import { toCheckoutStatus } from "./checkout";
import { formatDateTime, formatTime } from "./date";
import { toDepositRest } from "./deposit";
import { formatPaise } from "./money";

type Text = { title: string; message: string };

/** What is going on with a self-drive booking, in simple words. */
export function toSelfDriveText(booking: SelfDriveBooking, details: BookingDetails): Text {
  const { payment, deposit, centre } = details;
  const { start, end } = booking.range;
  const where = centre?.name ?? "the centre";
  const refunded = payment?.refundedPaise ? formatPaise(payment.refundedPaise) : undefined;
  const rest = deposit ? toDepositRest(deposit) : 0;
  const licence = "Bring your original driving licence.";

  const texts: Record<SelfDriveBookingState, [title: string, message: string]> = {
    PENDING_PAYMENT:
      toCheckoutStatus(details) === "PROCESSING"
        ? ["We're waiting for your payment", "Please don't pay again. You'll see the result here."]
        : ["Pay to confirm your booking", `We keep this car for you until ${formatTime(booking.holdExpiresAt)}.`],
    CONFIRMED: ["Your booking is confirmed", `Collect the car at ${where} on ${formatDateTime(start)}. ${licence}`],
    READY_FOR_PICKUP: ["Your car is ready", `It waits for you at ${where} on ${formatDateTime(start)}. ${licence}`],
    PICKED_UP: ["Have a good drive", `Bring the car back to ${where} by ${formatDateTime(end)}, with the same amount of fuel.`],
    OVERDUE: ["Please return the car", `It should have been back at ${where} by ${formatDateTime(end)}. A late return is charged from your deposit.`],
    RETURNED: ["Thank you, the car is back", "Our staff check the car now. Then you see here how much of your deposit you get back."],
    INSPECTED:
      rest > 0
        ? ["The car was checked", `${formatPaise(rest)} of your deposit is on its way back to you.`]
        : ["The car was checked", "The charges used your whole deposit."],
    COMPLETED:
      rest > 0
        ? ["Your rental is finished", `We sent ${formatPaise(rest)} of your deposit back. Thank you for driving with us.`]
        : ["Your rental is finished", "The charges used your whole deposit."],
    EXPIRED: ["This booking has expired", "The time to pay ran out, or the car was just taken. You haven't paid anything."],
    CANCELLED: ["This booking was cancelled", refunded ? `You get ${refunded} back.` : "You haven't paid anything."],
    NO_SHOW: ["You didn't collect the car", `The rental isn't refunded, but you get your deposit of ${refunded ?? "this booking"} back.`],
  };
  const [title, message] = texts[booking.state];
  return { title, message };
}
