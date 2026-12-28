import type { DriverEarnings, Earning, EarningAmounts, Earnings, Payout } from "@car-rentals/contracts";
import { formatDate } from "./date";
import { paiseToRupees } from "./money";
import { toDriverMoney, toPartnerMoney, toPayeeView, type MoneySummaryView, type PayeeView } from "./money-summary";
import type { PriceView } from "./price";
import { MODE_LABELS, type StateView } from "./state";

const PAYOUT_STATE_VIEWS: Record<Payout["state"], StateView> = {
  PLANNED: { label: "Planned", tone: "info" },
  PAID: { label: "Paid", tone: "success" },
};

export type PayoutView = { id: string; week: string; payDate: string; amount: number; state: StateView };
export type EarningView = { bookingId: string; modeLabel: string; car: string; date: string; amount: number };

/** The same for partners and drivers. */
type EarningsLists = { payouts: PayoutView[]; earnings: EarningView[] };
/** `fee`: the part the platform keeps, e.g. "20%". `drivers`: what the partner pays to each of them. */
export type EarningsView = EarningsLists & { fee: string; money: MoneySummaryView; drivers: PayeeView[] };
/** `share`: the driver's part of what the partner gets, e.g. "40%". */
export type DriverEarningsView = EarningsLists & { share: string; money: MoneySummaryView };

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

const toEarningView = ({ bookingId, mode, vehicle, earnedAt, amountPaise }: Omit<Earning, "basePaise" | "feePaise" | "extraChargesPaise">): EarningView => ({
  bookingId,
  modeLabel: MODE_LABELS[mode],
  car: `${vehicle.name}, ${vehicle.plate}`,
  date: formatDate(earnedAt),
  amount: paiseToRupees(amountPaise),
});

const toLists = ({ earnings, payouts }: Pick<DriverEarnings, "earnings" | "payouts">): EarningsLists => ({
  payouts: payouts.map(toPayoutView),
  earnings: earnings.map(toEarningView),
});

export const toEarningsView = (earnings: Earnings): EarningsView => ({
  ...toLists(earnings),
  fee: `${earnings.feeBps / 100}%`,
  money: toPartnerMoney(earnings),
  drivers: earnings.drivers.map(toPayeeView),
});

export const toDriverEarningsView = (earnings: DriverEarnings): DriverEarningsView => ({
  ...toLists(earnings),
  share: `${earnings.shareBps / 100}%`,
  money: toDriverMoney(earnings),
});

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
