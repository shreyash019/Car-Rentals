import { describe, expect, it } from "vitest";
import type { DriverEarnings, Earnings, MoneyWeek } from "@car-rentals/contracts";
import { formatRupeesShort } from "./money";
import { toDriverMoney, toPartnerMoney, toPlatformEarningsView } from "./money-summary";

const week = (day: string, paidPaise: number, pendingPaise: number): MoneyWeek => {
  const start = new Date(`${day}T00:00:00+05:30`);
  return { range: { start: start.toISOString(), end: new Date(start.getTime() + 7 * 24 * 3_600_000).toISOString() }, paidPaise, pendingPaise };
};
const PLANNED = { id: "payout-1", ...week("2026-12-21", 0, 0), amountPaise: 800_00, state: "PLANNED" as const, payAt: "2026-12-27T18:30:00.000Z" };
const totals = { earnedPaise: 1000_00, paidPaise: 200_00, pendingPaise: 800_00 };
const none = { earnedPaise: 0, paidPaise: 0, pendingPaise: 0 };

describe("short amounts", () => {
  it.each([[0, "₹0"], [95.4, "₹95"], [999, "₹999"], [4260, "₹4.3K"], [8000, "₹8K"], [12_400, "₹12K"], [1_24_000, "₹1.2L"], [2_30_00_000, "₹2.3Cr"]])("%s → %s", (rupees, text) =>
    expect(formatRupeesShort(rupees)).toBe(text),
  );
});

describe("a partner", () => {
  const earnings: Earnings = {
    feeBps: 2000,
    earnings: [],
    payouts: [PLANNED],
    totals,
    weeks: [week("2026-12-14", 200_00, 0), week("2026-12-21", 0, 800_00)],
    split: { totalPaise: 1250_00, keptPaise: 700_00, driversPaise: 300_00, feePaise: 250_00 },
    drivers: [{ id: "driver-1", name: "Test Driver", paidPaise: 0, owedPaise: 320_00, payAt: PLANNED.payAt }],
    owedToDriversPaise: 320_00,
    expectedPaise: 500_00,
  };

  it("sees what is earned, to pay and pending, with dates", () => {
    const { cards, split, weeks } = toPartnerMoney(earnings);
    expect(cards.map(({ id, amount }) => [id, amount])).toEqual([["earned", 1000], ["to-pay", 320], ["pending", 800]]);
    expect(cards[0]?.hint).toBe("You keep ₹700 after your drivers are paid.");
    expect(cards[1]?.hint).toBe("Due on 28 Dec 2026.");
    expect(cards[2]?.hint).toBe("We pay you on 28 Dec 2026. Open bookings bring about ₹500 more.");
    expect(split?.parts.map((p) => p.value)).toEqual([700, 300, 250]);
    expect(weeks.items[1]).toMatchObject({ label: "21 Dec", detail: "21 Dec – 27 Dec 2026", paid: 0, pending: 800 });
  });

  it("is told when there is nothing", () => {
    const { cards, weeks } = toPartnerMoney({ ...earnings, payouts: [], totals: none, weeks: [week("2026-12-21", 0, 0)], drivers: [], owedToDriversPaise: 0, expectedPaise: 0 });
    expect(cards.slice(1).map((c) => c.hint)).toEqual(["Nothing to pay now.", "Nothing is waiting."]);
    expect(weeks.isEmpty).toBe(true);
  });
});

it("a driver has nothing to pay", () => {
  const earnings: DriverEarnings = { shareBps: 4000, earnings: [], payouts: [PLANNED], totals, weeks: [week("2026-12-21", 0, 800_00)] };
  const { cards, split } = toDriverMoney(earnings);
  expect(cards.map(({ id, hint }) => [id, hint])).toEqual([["earned", "₹200 is already paid to you."], ["pending", "Your partner pays you on 28 Dec 2026."]]);
  expect(split).toBeUndefined();
});

it("an admin sees each debt, and deposits apart from the earnings", () => {
  const { fee, money } = toPlatformEarningsView({
    feeBps: 2000,
    totals: { earnedPaise: 300_00, paidPaise: 250_00, pendingPaise: 50_00 },
    weeks: [week("2026-12-21", 250_00, 50_00)],
    split: { totalPaise: 1500_00, feePaise: 250_00, depositKeptPaise: 100_00, partnersPaise: 1000_00, taxPaise: 150_00 },
    owed: { totalPaise: 1050_00, partnersPaise: 800_00, taxPaise: 150_00, refundsPaise: 100_00 },
    unpaidPaise: 263_00,
    depositsHeldPaise: 5000_00,
    partners: [],
  });
  expect(fee).toBe("20%");
  expect(money.cards.map(({ id, amount }) => [id, amount])).toEqual([["earned", 250], ["to-pay", 1050], ["pending", 263], ["held", 5000]]);
  expect(money.cards[1]?.hint).toBe("For partners ₹800, tax ₹150, refunds ₹100.");
  expect(money.split?.parts.map((p) => p.id)).toEqual(["fee", "partners", "deposits", "tax"]);
});
