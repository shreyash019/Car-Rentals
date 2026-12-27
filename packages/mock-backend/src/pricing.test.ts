import { describe, expect, it } from "vitest";
import { DEFAULT_RATES, depositRefund, priceCab, priceHourly, priceSelfDrive, rentalDays, repriceHourly } from "./pricing";

const range = (hours: number) => ({
  start: "2027-01-01T00:00:00.000Z",
  end: new Date(Date.UTC(2027, 0, 1) + hours * 3_600_000).toISOString(),
});

describe("examples from section 4 of the requirements", () => {
  it("cab: sedan, 12 km = ₹228", () => {
    expect(priceCab(DEFAULT_RATES, "SEDAN", 12).totalPaise).toBe(228_00);
  });
  it("hourly: 40 km and 4 hours = ₹1,480", () => {
    expect(priceHourly(DEFAULT_RATES, "SEDAN", 40, range(4)).totalPaise).toBe(1_480_00);
  });
  it("self-drive: 2 days at ₹900 = ₹6,800 now and ₹4,900 back", () => {
    const { price, depositPaise, depositDeductionPaise } = priceSelfDrive(DEFAULT_RATES, 900_00, range(48));
    expect(price.totalPaise).toBe(6_800_00);
    expect(depositDeductionPaise).toBe(100_00);
    expect(depositRefund(depositPaise, depositDeductionPaise, 0)).toBe(4_900_00);
  });
});

describe("the same rates again, for a longer booking or the final bill", () => {
  it.each([0, 500, 1250])("gives what a new price would give, with a tax of %i bps", (taxBps) => {
    const rates = { ...DEFAULT_RATES, taxBps };
    const accepted = priceHourly(rates, "SUV", 40, range(4));
    expect(repriceHourly(accepted, 53, 6.5)).toEqual(priceHourly(rates, "SUV", 53, range(6.5)));
  });
});

describe("edge cases", () => {
  it("never refunds less than zero", () => expect(depositRefund(5000, 100, 9000)).toBe(0));
  it("counts part of a day as a day, with a minimum of one", () => {
    expect([1, 24, 25, 48].map((h) => rentalDays(range(h)))).toEqual([1, 1, 2, 2]);
  });
  it("prices half hours", () => expect(priceHourly(DEFAULT_RATES, "SEDAN", 10, range(1.5)).totalPaise).toBeGreaterThan(0));
  it("keeps whole paise for part kilometres", () => {
    expect(Number.isInteger(priceCab(DEFAULT_RATES, "SEDAN", 7.3).totalPaise)).toBe(true);
  });
  it("adds tax as its own line, and never on the deposit", () => {
    const { price } = priceSelfDrive({ ...DEFAULT_RATES, taxBps: 1000 }, 900_00, range(24));
    expect(price.lines.find((l) => l.code === "TAX")?.amountPaise).toBe(90_00);
    expect(price.totalPaise).toBe(900_00 + 90_00 + 5_000_00);
  });
});
