import type { DriverEarnings, Earnings, MoneyWeek, Payee, PlatformEarnings } from "@car-rentals/contracts";
import { formatDate, formatDay } from "./date";
import { formatPaise, paiseToRupees } from "./money";

// Earnings pages of partners, drivers and admins. They look the same, so people can compare them.

export type MoneyCardView = { id: "earned" | "to-pay" | "pending" | "held"; label: string; /** Rupees. */ amount: number; hint: string };
export type MoneyPartView = {
  id: string;
  label: string;
  /** Rupees. */
  value: number;
  /** "primary" is always the money of the person who looks at it. */
  tone: "primary" | "callout" | "highlight" | "neutral";
};
export type MoneyWeekView = { id: string; label: string; detail: string; /** Rupees. */ paid: number; pending: number };
export type PayeeView = { id: string; name: string; /** Rupees. */ owed: number; paid: number; payDate?: string };

export type MoneySummaryView = {
  cards: MoneyCardView[];
  /** Where the money of finished bookings went. Missing when there is only one part. */
  split?: { note: string; parts: MoneyPartView[] };
  /** Oldest first. */
  weeks: { paidLabel: string; pendingLabel: string; items: MoneyWeekView[]; isEmpty: boolean };
};

const lastDayOf = (end: string) => new Date(Date.parse(end) - 1).toISOString();

function toWeeks(weeks: MoneyWeek[], paidLabel: string, pendingLabel: string): MoneySummaryView["weeks"] {
  return {
    paidLabel,
    pendingLabel,
    items: weeks.map(({ range, paidPaise, pendingPaise }) => ({
      id: range.start,
      label: formatDay(range.start),
      detail: `${formatDay(range.start)} – ${formatDate(lastDayOf(range.end))}`,
      paid: paiseToRupees(paidPaise),
      pending: paiseToRupees(pendingPaise),
    })),
    isEmpty: weeks.every((week) => week.paidPaise + week.pendingPaise === 0),
  };
}

export const toPayeeView = ({ id, name, owedPaise, paidPaise, payAt }: Payee): PayeeView => ({
  id,
  name,
  owed: paiseToRupees(owedPaise),
  paid: paiseToRupees(paidPaise),
  payDate: payAt && formatDate(payAt),
});

/** Payouts are newest first, so the last planned one comes next. */
const nextPayDate = ({ payouts }: Pick<Earnings, "payouts">) => {
  const next = payouts.findLast((p) => p.state === "PLANNED");
  return next && formatDate(next.payAt);
};

export function toPartnerMoney(earnings: Earnings): MoneySummaryView {
  const { totals, split, drivers, owedToDriversPaise, expectedPaise, weeks } = earnings;
  const payDate = nextPayDate(earnings);
  const driversPayAt = drivers.find((d) => d.payAt)?.payAt;
  const pendingHint = payDate ? `We pay you on ${payDate}.` : "Nothing is waiting.";
  const expectedHint = expectedPaise > 0 ? ` Open bookings bring about ${formatPaise(expectedPaise)} more.` : "";
  return {
    cards: [
      { id: "earned", label: "Earned so far", amount: paiseToRupees(totals.earnedPaise), hint: `You keep ${formatPaise(split.keptPaise)} after your drivers are paid.` },
      { id: "to-pay", label: "You pay to drivers", amount: paiseToRupees(owedToDriversPaise), hint: driversPayAt ? `Due on ${formatDate(driversPayAt)}.` : "Nothing to pay now." },
      { id: "pending", label: "Pending", amount: paiseToRupees(totals.pendingPaise), hint: pendingHint + expectedHint },
    ],
    split: {
      note: `Customers paid ${formatPaise(split.totalPaise)} for finished bookings, without tax.`,
      parts: [
        { id: "kept", label: "You keep", value: paiseToRupees(split.keptPaise), tone: "primary" },
        { id: "drivers", label: "Your drivers", value: paiseToRupees(split.driversPaise), tone: "callout" },
        { id: "fee", label: "Platform fee", value: paiseToRupees(split.feePaise), tone: "highlight" },
      ],
    },
    weeks: toWeeks(weeks, "Paid to you", "Pending"),
  };
}

export function toDriverMoney(earnings: DriverEarnings): MoneySummaryView {
  const { totals, weeks } = earnings;
  const payDate = nextPayDate(earnings);
  return {
    cards: [
      { id: "earned", label: "Earned so far", amount: paiseToRupees(totals.earnedPaise), hint: `${formatPaise(totals.paidPaise)} is already paid to you.` },
      { id: "pending", label: "Pending", amount: paiseToRupees(totals.pendingPaise), hint: payDate ? `Your partner pays you on ${payDate}.` : "Nothing is waiting." },
    ],
    weeks: toWeeks(weeks, "Paid to you", "Pending"),
  };
}

export type PlatformEarningsView = { fee: string; money: MoneySummaryView; partners: PayeeView[] };

export function toPlatformEarningsView({ feeBps, totals, weeks, split, owed, unpaidPaise, depositsHeldPaise, partners }: PlatformEarnings): PlatformEarningsView {
  const owedParts = [`partners ${formatPaise(owed.partnersPaise)}`, `tax ${formatPaise(owed.taxPaise)}`, `refunds ${formatPaise(owed.refundsPaise)}`];
  return {
    fee: `${feeBps / 100}%`,
    money: {
      cards: [
        { id: "earned", label: "Earned so far", amount: paiseToRupees(totals.paidPaise), hint: "Platform fees from bookings that are finished and paid." },
        { id: "to-pay", label: "We have to pay", amount: paiseToRupees(owed.totalPaise), hint: `For ${owedParts.join(", ")}.` },
        { id: "pending", label: "Pending", amount: paiseToRupees(unpaidPaise), hint: "Customers still have to pay this for finished trips." },
        { id: "held", label: "Deposits held", amount: paiseToRupees(depositsHeldPaise), hint: "Not our money. It goes back after the rental." },
      ],
      split: {
        note: `Customers paid ${formatPaise(split.totalPaise)} for finished bookings, with tax.`,
        parts: [
          { id: "fee", label: "Platform fee", value: paiseToRupees(split.feePaise), tone: "primary" },
          { id: "partners", label: "Partners", value: paiseToRupees(split.partnersPaise), tone: "callout" },
          { id: "deposits", label: "Kept from deposits", value: paiseToRupees(split.depositKeptPaise), tone: "highlight" },
          { id: "tax", label: "Tax", value: paiseToRupees(split.taxPaise), tone: "neutral" },
        ],
      },
      weeks: toWeeks(weeks, "Paid by customers", "Not paid yet"),
    },
    partners: partners.map(toPayeeView),
  };
}
