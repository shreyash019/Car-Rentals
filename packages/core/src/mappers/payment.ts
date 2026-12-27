import type { Payment } from "@car-rentals/contracts";
import { formatDateTime } from "./date";
import { paiseToRupees } from "./money";
import { PAYMENT_STATE_VIEWS, type StateView } from "./state";

/** Amounts in rupees. */
export type PaymentView = { id: string; label: string; state: StateView; amount: number; refunded: number; time: string };

export const toPaymentView = ({ id, createdAt, state, amountPaise, refundedPaise }: Payment, label: string): PaymentView => ({
  id,
  label,
  time: formatDateTime(createdAt),
  state: PAYMENT_STATE_VIEWS[state],
  amount: paiseToRupees(amountPaise),
  refunded: paiseToRupees(refundedPaise),
});
