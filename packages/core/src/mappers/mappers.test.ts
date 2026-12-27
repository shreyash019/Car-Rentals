import type { FinalBill, HourlyBooking } from "@car-rentals/contracts";
import { describe, expect, it } from "vitest";
import { GatewayError, toUserError } from "../error";
import { formatDateTime, formatRange } from "./date";
import { toExtendOptions } from "./extend";
import { toUsedTime } from "./final-bill";
import { toLengthLabel } from "./length";
import { formatRupees } from "./money";
import { toPriceView } from "./price";
import { toSearchAgain } from "./search-again";

describe("toPriceView", () => {
  it("converts paise to rupees and explains each line", () => {
    const view = toPriceView({
      lines: [
        { code: "BASE_FARE", amountPaise: 6000 },
        { code: "DISTANCE", amountPaise: 16800, quantity: 12, unit: "KM", unitPricePaise: 1400 },
        { code: "TIME", amountPaise: 25050, quantity: 1, unit: "HOUR", unitPricePaise: 25050 },
      ],
      totalPaise: 47850,
    });
    expect(view.total).toBe(478.5);
    expect(view.lines).toEqual([
      { id: "BASE_FARE", label: "Base fare", detail: undefined, amount: 60 },
      { id: "DISTANCE", label: "Distance", detail: "12 km × ₹14", amount: 168 },
      { id: "TIME", label: "Car and driver", detail: "1 hour × ₹250.50", amount: 250.5 },
    ]);
  });
});

describe("dates", () => {
  it("shows Indian time, even when the UTC date is different", () => {
    expect(formatDateTime("2026-12-27T20:00:00.000Z")).toBe("28 Dec 2026, 1:30 am");
  });

  it("leaves out the second date on the same day", () => {
    expect(formatRange({ start: "2026-12-27T04:30:00.000Z", end: "2026-12-27T08:30:00.000Z" })).toBe(
      "27 Dec 2026, 10:00 am – 2:00 pm",
    );
    expect(formatRange({ start: "2026-12-27T04:30:00.000Z", end: "2026-12-28T04:30:00.000Z" })).toBe(
      "27 Dec 2026, 10:00 am – 28 Dec 2026, 10:00 am",
    );
  });
});

describe("toUserError", () => {
  it("never shows the raw message", () => {
    const error = new GatewayError({
      code: "VEHICLE_UNAVAILABLE",
      message: "exclusion constraint violated",
      fieldErrors: {},
      retryable: false,
      requestId: "r-1",
    });
    expect(toUserError(error)).toMatchObject({ canRetry: false, requestId: "r-1" });
    expect(toUserError(error).message).not.toContain("constraint");
    expect(toUserError(new TypeError("x is undefined")).message).not.toContain("undefined");
  });
});

it("writes amounts the way the Price component shows them", () => {
  expect([95, 426.3, 307.85, 123456].map(formatRupees)).toEqual(["₹95", "₹426.30", "₹307.85", "₹1,23,456"]);
});

describe("lengths", () => {
  it("names them in simple words", () => {
    expect([30, 60, 90, 24 * 60, 48 * 60, 24.5 * 60].map(toLengthLabel)).toEqual([
      "30 minutes",
      "1 hour",
      "1.5 hours",
      "24 hours (1 day)",
      "2 days",
      "24.5 hours",
    ]);
  });

  it.each([
    [240, 4, "4 h"],
    [290, 5, "4 h 50 min, charged as 5 hours"],
    [10, 0.5, "10 min, charged as 30 minutes"],
  ])("explains %i minutes charged as %d hours", (usedMinutes, hours, text) => {
    const price = { lines: [{ code: "TIME", amountPaise: 100, quantity: hours, unit: "HOUR", unitPricePaise: 1 }], totalPaise: 100 } satisfies FinalBill["price"];
    expect(toUsedTime({ usedMinutes, usedKm: 1, price, paidPaise: 100, differencePaise: 0 })).toBe(text);
  });
});

describe("a longer hourly booking", () => {
  const booking = (end: string): HourlyBooking => ({
    id: "b1",
    customerId: "user-1",
    mode: "HOURLY",
    state: "CONFIRMED",
    price: { lines: [{ code: "TIME", amountPaise: 100 }], totalPaise: 100 },
    range: { start: "2027-02-01T04:30:00.000Z", end },
    timeline: [{ state: "CONFIRMED", at: "2027-01-10T06:00:00.000Z" }],
    pickup: { id: "airport", label: "Delhi Airport, Terminal 3", lat: 13, lng: 77 },
    expectedKm: 40,
    vehicleType: "SEDAN",
    vehicleId: "vehicle-1",
    holdExpiresAt: "2027-01-10T06:10:00.000Z",
    createdAt: "2027-01-10T06:00:00.000Z",
  });

  it("offers later ends, never more than 30 days in total", () => {
    const options = toExtendOptions(booking("2027-02-01T08:30:00.000Z"));
    expect(options[0]).toEqual({ id: "2027-02-01T09:00:00.000Z", label: "30 minutes" });
    expect(options.at(-1)?.label).toBe("29 days");
    expect(toExtendOptions(booking("2027-03-03T04:30:00.000Z"))).toEqual([]);
    expect(toExtendOptions({ ...booking("2027-02-01T08:30:00.000Z"), state: "COMPLETED" })).toEqual([]);
  });

  it("searches again with a length from the list", () => {
    // 2 days and 4 hours isn't in the list.
    expect(toSearchAgain(booking("2027-02-03T08:30:00.000Z")).form).toMatchObject({ minutes: String(3 * 24 * 60) });
    expect(toSearchAgain(booking("2027-02-01T08:30:00.000Z")).form).toMatchObject({ minutes: "240" });
  });
});
