import type { Price, PriceLine, PriceLineCode } from "@car-rentals/contracts";
import { formatRupees, paiseToRupees } from "./money";

/** Amounts are in rupees, ready for the UI package. */
export type PriceView = {
  lines: { id: string; label: string; detail?: string; amount: number }[];
  total: number;
};

const LABELS: Record<PriceLineCode, string> = {
  BASE_FARE: "Base fare",
  DISTANCE: "Distance",
  TIME: "Car and driver",
  RENTAL: "Rental",
  SECURITY_DEPOSIT: "Security deposit",
  TAX: "Taxes",
};

const UNITS = { KM: ["km", "km"], HOUR: ["hour", "hours"], DAY: ["day", "days"] } as const;

function toDetail({ quantity, unit, unitPricePaise }: PriceLine): string | undefined {
  if (quantity === undefined || unit === undefined || unitPricePaise === undefined) return undefined;
  const name = UNITS[unit][quantity === 1 ? 0 : 1];
  return `${quantity} ${name} × ${formatRupees(paiseToRupees(unitPricePaise))}`;
}

export function toPriceView({ lines, totalPaise }: Price): PriceView {
  return {
    lines: lines.map((line) => ({
      id: line.code,
      label: LABELS[line.code],
      detail: toDetail(line),
      amount: paiseToRupees(line.amountPaise),
    })),
    total: paiseToRupees(totalPaise),
  };
}
