import type { Place, Price, PriceLine, Rates, TimeRange, VehicleType } from "@car-rentals/contracts";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Sample rates. An admin can change them. */
export const DEFAULT_RATES: Rates = {
  cab: {
    HATCHBACK: { basePaise: 50_00, perKmPaise: 12_00 },
    SEDAN: { basePaise: 60_00, perKmPaise: 14_00 },
    SUV: { basePaise: 90_00, perKmPaise: 19_00 },
    PREMIUM: { basePaise: 150_00, perKmPaise: 28_00 },
  },
  hourly: {
    HATCHBACK: { perKmPaise: 10_00, perHourPaise: 200_00 },
    SEDAN: { perKmPaise: 12_00, perHourPaise: 250_00 },
    SUV: { perKmPaise: 16_00, perHourPaise: 340_00 },
    PREMIUM: { perKmPaise: 25_00, perHourPaise: 600_00 },
  },
  selfDriveDepositPaise: 5_000_00,
  depositDeductionBps: 200,
  returnFees: { latePerDayPaise: 500_00, fuelPerEighthPaise: 400_00 },
  taxBps: 0,
};

const applyBps = (paise: number, bps: number) => Math.round((paise * bps) / 10_000);

/** Adds the tax line. Deposits are not taxed, so add them after this. */
function withTax(lines: PriceLine[], taxBps: number): PriceLine[] {
  const subtotal = lines.reduce((sum, l) => sum + l.amountPaise, 0);
  return [...lines, { code: "TAX", amountPaise: applyBps(subtotal, taxBps) }];
}

function toPrice(lines: PriceLine[]): Price {
  return { lines, totalPaise: lines.reduce((sum, l) => sum + l.amountPaise, 0) };
}

const perUnit = (
  code: PriceLine["code"],
  quantity: number,
  unit: NonNullable<PriceLine["unit"]>,
  unitPricePaise: number,
): PriceLine => ({ code, quantity, unit, unitPricePaise, amountPaise: Math.round(quantity * unitPricePaise) });

export function priceCab(rates: Rates, type: VehicleType, distanceKm: number): Price {
  const { basePaise, perKmPaise } = rates.cab[type];
  return toPrice(
    withTax([{ code: "BASE_FARE", amountPaise: basePaise }, perUnit("DISTANCE", distanceKm, "KM", perKmPaise)], rates.taxBps),
  );
}

export const hoursOf = (range: TimeRange) => (Date.parse(range.end) - Date.parse(range.start)) / HOUR_MS;

type HourlyTerms = { perKmPaise: number; perHourPaise: number; taxBps: number };

function hourlyPrice({ perKmPaise, perHourPaise, taxBps }: HourlyTerms, km: number, hours: number): Price {
  return toPrice(withTax([perUnit("DISTANCE", km, "KM", perKmPaise), perUnit("TIME", hours, "HOUR", perHourPaise)], taxBps));
}

export function priceHourly(rates: Rates, type: VehicleType, km: number, range: TimeRange): Price {
  return hourlyPrice({ ...rates.hourly[type], taxBps: rates.taxBps }, km, hoursOf(range));
}

/** The same rates as a price the customer accepted, even when the rates have changed since. */
export function repriceHourly(accepted: Price, km: number, hours: number): Price {
  const line = (code: PriceLine["code"]) => accepted.lines.find((l) => l.code === code);
  const tax = line("TAX")?.amountPaise ?? 0;
  const terms = {
    perKmPaise: line("DISTANCE")?.unitPricePaise ?? 0,
    perHourPaise: line("TIME")?.unitPricePaise ?? 0,
    // Exact for every amount above ₹100, and an hourly booking always costs more.
    taxBps: Math.round((tax * 10_000) / (accepted.totalPaise - tax)),
  };
  return hourlyPrice(terms, km, hours);
}

/** Part of a day counts as a full day, with a minimum of one. */
export function rentalDays(range: TimeRange): number {
  return Math.max(1, Math.ceil((Date.parse(range.end) - Date.parse(range.start)) / DAY_MS));
}

export function priceSelfDrive(rates: Rates, dailyRatePaise: number, range: TimeRange) {
  const depositPaise = rates.selfDriveDepositPaise;
  const rental = withTax([perUnit("RENTAL", rentalDays(range), "DAY", dailyRatePaise)], rates.taxBps);
  return {
    price: toPrice([...rental, { code: "SECURITY_DEPOSIT", amountPaise: depositPaise }]),
    depositPaise,
    depositDeductionPaise: applyBps(depositPaise, rates.depositDeductionBps),
    returnFees: rates.returnFees,
  };
}

/** Never below zero. */
export function depositRefund(depositPaise: number, deductionPaise: number, extraChargesPaise: number): number {
  return Math.max(0, depositPaise - deductionPaise - extraChargesPaise);
}

const EARTH_RADIUS_KM = 6371;
/** Roads are longer than a straight line. */
const ROAD_FACTOR = 1.3;

/** Estimated road distance, to one decimal and at least 1 km. */
export function roadDistanceKm(a: Place, b: Place): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h)) * ROAD_FACTOR;
  return Math.max(1, Math.round(km * 10) / 10);
}
