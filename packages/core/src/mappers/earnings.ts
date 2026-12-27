import type { Earning, EarningAmounts, Earnings, Payout } from "@car-rentals/contracts";
import { formatDate } from "./date";
import { paiseToRupees } from "./money";
import type { PriceView } from "./price";
import { MODE_LABELS, type StateView } from "./state";

const PAYOUT_STATE_VIEWS: Record<Payout["state"], StateView> = {
  PLANNED: { label: "Planned", tone: "info" },
  PAID: { label: "Paid", tone: "success" },
};

export type PayoutView = { id: string; week: string; payDate: string; amount: number; state: StateView };
export type EarningView = { bookingId: string; modeLabel: string; car: string; date: string; amount: number };

export type EarningsView = {
  /** e.g. "20%". */
  fee: string;
  /** The payout that comes next. */
  next?: PayoutView;
  /** Rupees, paid so far. */
  paid: number;
  payouts: PayoutView[];
  earnings: EarningView[];
};

export function toPayoutView({ id, range, payAt, amountPaise, state }: Payout): PayoutView {
  // The end is the first moment of the next week.
  const lastDay = new Date(Date.parse(range.end) - 1).toISOString();
  return {
    id,
    week: `${formatDate(range.start)} – ${formatDate(lastDay)}`,
    payDate: formatDate(payAt),
    amount: paiseToRupees(amountPaise),
    state: PAYOUT_STATE_VIEWS[state],
  };
}

const toEarningView = ({ bookingId, mode, vehicle, earnedAt, amountPaise }: Earning): EarningView => ({
  bookingId,
  modeLabel: MODE_LABELS[mode],
  car: `${vehicle.name}, ${vehicle.plate}`,
  date: formatDate(earnedAt),
  amount: paiseToRupees(amountPaise),
});

export function toEarningsView({ feeBps, earnings, payouts }: Earnings): EarningsView {
  // Payouts are newest first, so the last planned one comes next.
  const next = payouts.findLast((p) => p.state === "PLANNED");
  const paidPaise = payouts.filter((p) => p.state === "PAID").reduce((sum, p) => sum + p.amountPaise, 0);
  return {
    fee: `${feeBps / 100}%`,
    next: next && toPayoutView(next),
    paid: paiseToRupees(paidPaise),
    payouts: payouts.map(toPayoutView),
    earnings: earnings.map(toEarningView),
  };
}

/** How the amount for one booking is made up. */
export function toEarningBreakdown({ basePaise, feePaise, extraChargesPaise, amountPaise }: EarningAmounts): PriceView {
  return {
    lines: [
      { id: "base", label: "Price without tax and deposit", amount: paiseToRupees(basePaise) },
      { id: "fee", label: "Platform fee", amount: -paiseToRupees(feePaise) },
      ...(extraChargesPaise > 0 ? [{ id: "extra", label: "Late return, fuel and damage", amount: paiseToRupees(extraChargesPaise) }] : []),
    ],
    total: paiseToRupees(amountPaise),
  };
}
