import {
  NotifiedBookingStateSchema,
  type Booking,
  type DocumentRecord,
  type Notification,
  type NotificationPreferences,
  type Payment,
  type SupportRequest,
} from "@car-rentals/contracts";
import type { Database } from "./database";

/** Email is needed for the booking. Everything else waits for a yes. */
export const DEFAULT_PREFERENCES: NotificationPreferences = { email: true, sms: false, offers: false };

type Unread<T = Notification> = T extends Notification ? Omit<T, "isRead"> : never;

const about = ({ id, mode, range }: Booking) => ({ bookingId: id, mode, startsAt: range.start });

const fromBooking = (booking: Booking): Unread[] =>
  booking.timeline.flatMap(({ state, at }, i) => {
    const notified = NotifiedBookingStateSchema.safeParse(state).data;
    return notified ? [{ ...about(booking), id: `${booking.id}:${i}:${state}`, type: "BOOKING", state: notified, createdAt: at }] : [];
  });

function fromPayment(payment: Payment, booking: Booking): Unread[] {
  const { id, state, amountPaise, refundedPaise, createdAt, updatedAt } = payment;
  const message = (result: "PAID" | "FAILED" | "REFUNDED", paise: number, at: string): Unread => ({
    ...about(booking),
    id: `${id}:${result}`,
    type: "PAYMENT",
    result,
    amountPaise: paise,
    createdAt: at,
  });
  if (state === "CREATED" || state === "PROCESSING") return [];
  if (state === "FAILED") return [message("FAILED", amountPaise, updatedAt)];
  return [message("PAID", amountPaise, createdAt), ...(refundedPaise > 0 ? [message("REFUNDED", refundedPaise, updatedAt)] : [])];
}

const fromLicence = ({ id, state, updatedAt }: DocumentRecord): Unread[] =>
  state === "APPROVED" || state === "REJECTED" ? [{ id: `${id}:${state}:${updatedAt}`, type: "LICENCE", result: state, createdAt: updatedAt }] : [];

const fromSupport = ({ id, messages }: SupportRequest): Unread[] =>
  messages.flatMap(({ from, at }, i) => (from === "SUPPORT" ? [{ id: `${id}:${i}`, type: "SUPPORT", requestId: id, createdAt: at }] : []));

/**
 * Messages for one customer, newest first. They come from what really happened, so they can never disagree
 * with a booking. A real backend stores them when it receives an event.
 */
export function toNotifications(db: Omit<Database, "readNotificationIds">, customerId: string, readIds: ReadonlySet<string>): Notification[] {
  const bookings = db.bookings.filter((b) => b.customerId === customerId);
  const byId = new Map(bookings.map((b) => [b.id, b]));
  return [
    ...bookings.flatMap(fromBooking),
    ...db.payments.flatMap((p) => {
      const booking = byId.get(p.bookingId);
      return booking ? fromPayment(p, booking) : [];
    }),
    ...db.documents.filter((d) => d.ownerType === "CUSTOMER" && d.ownerId === customerId && d.kind === "DRIVING_LICENCE").flatMap(fromLicence),
    ...db.supportRequests.filter((r) => r.customerId === customerId).flatMap(fromSupport),
  ]
    .map((message) => ({ ...message, isRead: readIds.has(message.id) }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
