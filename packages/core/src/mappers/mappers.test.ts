import { describe, expect, it } from "vitest";
import { GatewayError, toUserError } from "../error";
import { formatDateTime, formatRange } from "./date";
import { formatRupees } from "./money";
import { toPriceView } from "./price";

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
