import { VehicleTypeSchema, type Offer, type Rates, type Vehicle, type VehicleType } from "@car-rentals/contracts";
import { formatDate } from "./date";
import { toReturnFeesNote } from "./deposit";
import { formatPaise, paiseToRupees } from "./money";
import { MODE_LABELS, VEHICLE_TYPE_LABELS } from "./state";

type Row = { id: VehicleType; type: string };

/** All amounts in rupees. */
export type PricingView = {
  cab: (Row & { base: number; perKm: number })[];
  hourly: (Row & { perHour: number; perKm: number })[];
  /** Cheapest car of each type. */
  selfDrive: (Row & { perDay: number })[];
  deposit: string;
  /** Part of the deposit that is always kept, e.g. "2%". */
  depositKept: string;
  /** What a late return and missing fuel cost. Empty when both are free. */
  returnFees: string;
  tax: string;
};

const formatBps = (bps: number) => `${bps / 100}%`;
const ROWS: Row[] = VehicleTypeSchema.options.map((id) => ({ id, type: VEHICLE_TYPE_LABELS[id] }));

export function toPricingView(rates: Rates, vehicles: Vehicle[]): PricingView {
  return {
    cab: ROWS.map((row) => ({ ...row, base: paiseToRupees(rates.cab[row.id].basePaise), perKm: paiseToRupees(rates.cab[row.id].perKmPaise) })),
    hourly: ROWS.map((row) => ({
      ...row,
      perHour: paiseToRupees(rates.hourly[row.id].perHourPaise),
      perKm: paiseToRupees(rates.hourly[row.id].perKmPaise),
    })),
    selfDrive: ROWS.flatMap((row) => {
      const prices = vehicles.filter((v) => v.type === row.id).map((v) => v.dailyRatePaise);
      return prices.length > 0 ? [{ ...row, perDay: paiseToRupees(Math.min(...prices)) }] : [];
    }),
    deposit: formatPaise(rates.selfDriveDepositPaise),
    depositKept: formatBps(rates.depositDeductionBps),
    returnFees: toReturnFeesNote(rates.returnFees),
    tax: formatBps(rates.taxBps),
  };
}

/** The cheapest kind of car of each mode, in rupees. A mode without a price is missing. */
export type StartingPrices = {
  cab?: { base: number; perKm: number };
  hourly?: { perHour: number; perKm: number };
  selfDrive?: { perDay: number };
};

/** `amounts`: compared in this order. The next one counts only when the first is equal. */
function findCheapest<T>(rows: T[], ...amounts: ((row: T) => number)[]): T | undefined {
  const compare = (a: T, b: T) => amounts.map((amount) => amount(a) - amount(b)).find((difference) => difference !== 0) ?? 0;
  return [...rows].sort(compare)[0];
}

/** For "from" prices. Both amounts of a mode belong to the same kind of car, so nobody sees a mix that doesn't exist. */
export const toStartingPrices = ({ cab, hourly, selfDrive }: Pick<PricingView, "cab" | "hourly" | "selfDrive">): StartingPrices => ({
  cab: findCheapest(cab, (row) => row.perKm, (row) => row.base),
  hourly: findCheapest(hourly, (row) => row.perHour, (row) => row.perKm),
  selfDrive: findCheapest(selfDrive, (row) => row.perDay),
});

export type OfferCardView = { id: string; code: string; title: string; modeLabel: string; details: string };

export const toOfferCardView = ({ id, code, mode, discountBps, maxDiscountPaise, endsAt }: Offer): OfferCardView => ({
  id,
  code,
  modeLabel: MODE_LABELS[mode],
  title: `${formatBps(discountBps)} off`,
  details: `Up to ${formatPaise(maxDiscountPaise)} off one booking. Until ${formatDate(endsAt)}.`,
});
