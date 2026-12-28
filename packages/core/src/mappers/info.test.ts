import { describe, expect, it } from "vitest";
import { toStartingPrices } from "./info";

const cab = (id: "HATCHBACK" | "SEDAN" | "SUV", base: number, perKm: number) => ({ id, type: id, base, perKm });

describe("toStartingPrices", () => {
  it("takes both amounts from the same kind of car", () => {
    const prices = toStartingPrices({ cab: [cab("SEDAN", 40, 14), cab("HATCHBACK", 50, 12)], hourly: [], selfDrive: [] });
    expect(prices.cab).toMatchObject({ base: 50, perKm: 12 });
  });

  it("compares the second amount when the first is equal", () => {
    const prices = toStartingPrices({ cab: [cab("SUV", 90, 12), cab("HATCHBACK", 50, 12)], hourly: [], selfDrive: [] });
    expect(prices.cab?.base).toBe(50);
  });

  it("has no price for a mode without cars", () => {
    expect(toStartingPrices({ cab: [], hourly: [], selfDrive: [] }).selfDrive).toBeUndefined();
  });
});
