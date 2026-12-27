import type { Notification, NotifiedBookingState } from "@car-rentals/contracts";
import { formatDateTime } from "./date";
import { formatPaise } from "./money";
import { MODE_LABELS } from "./state";

export type NotificationView = {
  id: string;
  title: string;
  message: string;
  time: string;
  isNew: boolean;
  /** What the message is about. */
  about: { type: "BOOKING"; bookingId: string } | { type: "LICENCE" } | { type: "SUPPORT"; requestId: string };
};

type Text = [title: string, message: string];

const BOOKING_TEXTS: Record<NotifiedBookingState, Text> = {
  CONFIRMED: ["Your booking is confirmed", "Open it to see what comes next."],
  DRIVER_ASSIGNED: ["You have a driver", "Open it to see the driver, the car and your start code."],
  DRIVER_ARRIVED: ["Your driver is here", "Check the number plate before you get in."],
  READY_FOR_PICKUP: ["Your car is ready", "Bring your original driving licence to the centre."],
  OVERDUE: ["Please return the car", "The return time has passed. A late return is charged from your deposit."],
  COMPLETED: ["Your booking is finished", "Open it to see the final price."],
  NO_DRIVER_FOUND: ["We couldn't find a driver", "You haven't paid anything. You can search again."],
  EXPIRED: ["Your booking has expired", "It wasn't paid in time, or the car was taken."],
  CANCELLED: ["Your booking was cancelled", "Open it to see what happens with your money."],
  NO_SHOW: ["You didn't collect the car", "The rental isn't refunded, but you get your deposit back."],
};

function toText(notification: Notification): Text {
  switch (notification.type) {
    case "BOOKING":
      return BOOKING_TEXTS[notification.state];
    case "PAYMENT": {
      const amount = formatPaise(notification.amountPaise);
      const texts: Record<typeof notification.result, Text> = {
        PAID: [`You paid ${amount}`, "Your receipt is with the booking."],
        FAILED: [`Your payment of ${amount} didn't go through`, "No money was taken."],
        REFUNDED: [`You get ${amount} back`, "The money goes back the way you paid."],
      };
      return texts[notification.result];
    }
    case "LICENCE":
      return notification.result === "APPROVED"
        ? ["Your driving licence is approved", "You can book self-drive cars now."]
        : ["Your driving licence wasn't approved", "Open it to see why, and send a new one."];
    case "SUPPORT":
      return ["We answered your problem", "Open it to read the answer, or to write back."];
  }
}

function toAbout(notification: Notification): NotificationView["about"] {
  switch (notification.type) {
    case "LICENCE":
      return { type: "LICENCE" };
    case "SUPPORT":
      return { type: "SUPPORT", requestId: notification.requestId };
    default:
      return { type: "BOOKING", bookingId: notification.bookingId };
  }
}

export function toNotificationView(notification: Notification): NotificationView {
  const [title, text] = toText(notification);
  return {
    id: notification.id,
    title,
    message: "mode" in notification ? `${MODE_LABELS[notification.mode]}, ${formatDateTime(notification.startsAt)}. ${text}` : text,
    time: formatDateTime(notification.createdAt),
    isNew: !notification.isRead,
    about: toAbout(notification),
  };
}
