import type { BookingSummaryView } from "./booking-list";
import type { LicenceView } from "./licence";
import { MODE_LABELS } from "./state";

/** Something that waits for the person who reads it. `about` says where it can be solved. */
export type Todo<About> = { id: string; tone: "info" | "warning" | "danger"; title: string; message: string; about: About };

export type CustomerTodo = Todo<{ type: "PAYMENT" | "LATE_CAR"; id: string } | { type: "LICENCE" }>;

/** A car that should be back, open payments, and a licence that wasn't approved. A licence that was never sent isn't here: many customers don't need one. */
export function toCustomerTodos(bookings: BookingSummaryView[], licence?: LicenceView): CustomerTodo[] {
  const late = bookings.flatMap(({ id, where, lateNote }): CustomerTodo[] =>
    lateNote ? [{ id: `late-${id}`, tone: "danger", title: `Bring the car back to ${where}`, message: lateNote, about: { type: "LATE_CAR", id } }] : [],
  );
  const payments = bookings
    .filter((b) => b.canPay)
    .map(({ id, mode, needsPayment, where, when }): CustomerTodo => {
      const trip = `${MODE_LABELS[mode]}: ${where}, ${when}.`;
      return {
        id,
        tone: "warning",
        title: needsPayment ? "Pay for your finished trip" : "Pay to keep your booking",
        message: needsPayment ? trip : `${trip} We keep the car only for a short time.`,
        about: { type: "PAYMENT", id },
      };
    });
  if (!licence?.wasRejected) return [...late, ...payments];
  return [...late, ...payments, { id: "licence", tone: "danger", title: licence.title, message: licence.message, about: { type: "LICENCE" } }];
}
