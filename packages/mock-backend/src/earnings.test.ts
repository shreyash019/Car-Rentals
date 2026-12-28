import { describe, expect, it } from "vitest";
import { DatabaseSchema } from "./database";
import { START, setUp } from "./test-helpers";

const [PARTNER, ARJUN, ADMIN] = ["user-4", "user-5", "user-6"];
const add = <T>(items: T[], toPaise: (item: T) => number) => items.reduce((sum, item) => sum + toPaise(item), 0);

function start() {
  const t = setUp();
  const as = <T>(userId: string, action: () => Promise<T>) => {
    t.demo.changeSettings({ userId });
    return action();
  };
  return {
    ...t,
    db: () => DatabaseSchema.parse(JSON.parse(t.rawData() ?? "null")),
    partner: () => as(PARTNER, () => t.gateways.partnerWork.getEarnings()),
    driver: () => as(ARJUN, () => t.gateways.driverTrips.getEarnings()),
    admin: () => as(ADMIN, () => t.gateways.adminBookings.getEarnings()),
  };
}

describe("one booking looks the same for every role", () => {
  it("partner, driver and platform agree on what is paid and owed", async () => {
    const t = start();
    const [partner, driver, platform] = [await t.partner(), await t.driver(), await t.admin()];
    expect(partner.drivers.find((d) => d.id === "driver-1")).toMatchObject({ owedPaise: driver.totals.pendingPaise, paidPaise: driver.totals.paidPaise });
    expect(platform.partners.find((p) => p.id === "partner-1")).toMatchObject({ owedPaise: partner.totals.pendingPaise, paidPaise: partner.totals.paidPaise });
  });

  it("splits a cab trip between the driver, the partner, the platform and tax", async () => {
    const t = start();
    // A rental that waits for its refund finishes first, so only the cab trip changes the numbers.
    t.passTime(10 * 60_000);
    const before = [await t.partner(), await t.driver(), await t.admin()] as const;
    // The customer pays for the trip that was still open. Its driver isn't Arjun.
    const trip = t.db().bookings.find((b) => b.mode === "CAB" && b.state === "COMPLETED" && !b.paymentId);
    if (!trip) throw new Error("No sample data");
    const total = trip.price.totalPaise;
    const tax = add(trip.price.lines.filter((l) => l.code === "TAX"), (l) => l.amountPaise);
    expect(before[2].unpaidPaise).toBe(total);
    t.demo.changeSettings({ userId: trip.customerId });
    await t.gateways.payments.pay(trip.id, "pay-1");
    t.passTime(60_000);

    const after = [await t.partner(), await t.driver(), await t.admin()] as const;
    const grew = (key: "keptPaise" | "driversPaise" | "feePaise") => after[0].split[key] - before[0].split[key];
    const fee = Math.round((total - tax) * 0.2);
    const drivers = Math.round((total - tax - fee) * 0.4);
    expect([grew("feePaise"), grew("driversPaise"), grew("keptPaise")]).toEqual([fee, drivers, total - tax - fee - drivers]);
    expect(after[1].totals).toEqual(before[1].totals);
    expect(after[2].unpaidPaise).toBe(0);
    expect(after[2].split.totalPaise - before[2].split.totalPaise).toBe(total);
    expect(after[2].split.taxPaise - before[2].split.taxPaise).toBe(tax);
    // The driver had earned it already, so nothing new is owed.
    expect(after[0].owedToDriversPaise).toBe(before[0].owedToDriversPaise);
  });
});

describe("the weeks of a chart", () => {
  it("are the last 8, oldest first, also without any money", async () => {
    const t = start();
    for (const { weeks, totals } of [await t.partner(), await t.driver(), await t.admin()]) {
      expect(weeks).toHaveLength(8);
      weeks.slice(1).forEach((week, i) => expect(week.range.start).toBe(weeks[i]?.range.end));
      const latest = weeks[7];
      expect(Date.parse(latest?.range.start ?? "")).toBeLessThanOrEqual(START.getTime());
      expect(Date.parse(latest?.range.end ?? "")).toBeGreaterThan(START.getTime());
      expect(add(weeks, (w) => w.pendingPaise)).toBe(totals.pendingPaise);
      expect(add(weeks, (w) => w.paidPaise)).toBeLessThanOrEqual(totals.paidPaise);
    }
    t.passTime(20 * 7 * 24 * 3_600_000);
    expect((await t.driver()).weeks.every((w) => w.paidPaise + w.pendingPaise === 0)).toBe(true);
  });

  it("turn from pending to paid on Monday", async () => {
    const t = start();
    const { totals } = await t.driver();
    expect(totals.pendingPaise).toBeGreaterThan(0);
    t.passTime(7 * 24 * 3_600_000);
    expect((await t.driver()).totals).toEqual({ earnedPaise: totals.earnedPaise, paidPaise: totals.earnedPaise, pendingPaise: 0 });
  });
});

describe("the platform", () => {
  it("counts refunds that wait and deposits that it only holds", async () => {
    const t = start();
    const platform = await t.admin();
    const { deposits } = t.db();
    const waiting = deposits.filter((d) => d.state === "REFUND_PENDING");
    expect(waiting.length).toBeGreaterThan(0);
    expect(platform.owed.refundsPaise).toBe(add(waiting, (d) => d.amountPaise - d.deductionPaise - d.extraChargesPaise));
    expect(platform.depositsHeldPaise).toBe(add(deposits.filter((d) => d.state === "HELD"), (d) => d.amountPaise));
  });
});
