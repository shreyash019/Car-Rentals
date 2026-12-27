import type { Centre, CentreInput, Offer, OfferInput, Rates, SaveRates, VehicleType } from "@car-rentals/contracts";
import type { CentreForm, OfferForm, RatesForm } from "../forms/admin";
import { toCentreView, type CentreView } from "./centre";
import { localToUtc } from "./date";
import { toOfferCardView, type OfferCardView } from "./info";
import { paiseToRupees } from "./money";
import { toPhoneFields } from "./phone";
import type { StateView } from "./state";

// Forms hold rupees and percentages as text. Contracts hold paise and basis points. This file changes one into the other.

const toText = (paise: number) => String(paiseToRupees(paise));
const toPaise = (rupees: string) => Math.round(Number(rupees) * 100);
const bpsToText = (bps: number) => String(bps / 100);
const toBps = (percent: string) => Math.round(Number(percent) * 100);

const forEachType = <T>(toValue: (type: VehicleType) => T): Record<VehicleType, T> => ({
  HATCHBACK: toValue("HATCHBACK"),
  SEDAN: toValue("SEDAN"),
  SUV: toValue("SUV"),
  PREMIUM: toValue("PREMIUM"),
});

export const toRatesForm = ({ cab, hourly, selfDriveDepositPaise, depositDeductionBps, returnFees, taxBps }: Rates): RatesForm => ({
  cab: forEachType((type) => ({ base: toText(cab[type].basePaise), perKm: toText(cab[type].perKmPaise) })),
  hourly: forEachType((type) => ({ perHour: toText(hourly[type].perHourPaise), perKm: toText(hourly[type].perKmPaise) })),
  deposit: toText(selfDriveDepositPaise),
  depositKept: bpsToText(depositDeductionBps),
  lateFee: toText(returnFees.latePerDayPaise),
  fuelFee: toText(returnFees.fuelPerEighthPaise),
  tax: bpsToText(taxBps),
});

export const toSaveRates = ({ cab, hourly, deposit, depositKept, lateFee, fuelFee, tax }: RatesForm): SaveRates => ({
  cab: forEachType((type) => ({ basePaise: toPaise(cab[type].base), perKmPaise: toPaise(cab[type].perKm) })),
  hourly: forEachType((type) => ({ perHourPaise: toPaise(hourly[type].perHour), perKmPaise: toPaise(hourly[type].perKm) })),
  selfDriveDepositPaise: toPaise(deposit),
  depositDeductionBps: toBps(depositKept),
  returnFees: { latePerDayPaise: toPaise(lateFee), fuelPerEighthPaise: toPaise(fuelFee) },
  taxBps: toBps(tax),
});

export type AdminCentreView = CentreView & { form: CentreForm };

export const toAdminCentreView = (centre: Centre): AdminCentreView => ({
  ...toCentreView(centre),
  form: { name: centre.name, address: centre.address, opensAt: centre.opensAt, closesAt: centre.closesAt, ...toPhoneFields(centre.phone) },
});

export const toCentreInput = ({ countryCode, phone, ...centre }: CentreForm): CentreInput => ({ ...centre, phone: `${countryCode}${phone}` });

export type AdminOfferView = OfferCardView & { state: StateView; canEnd: boolean };

export function toAdminOfferView(offer: Offer, now: Date): AdminOfferView {
  const canEnd = Date.parse(offer.endsAt) > now.getTime();
  return { ...toOfferCardView(offer), canEnd, state: canEnd ? { label: "Active", tone: "success" } : { label: "Ended", tone: "neutral" } };
}

export const toOfferInput = ({ code, mode, discount, maxDiscount, endsOn }: OfferForm): OfferInput => ({
  code,
  mode,
  discountBps: toBps(discount),
  maxDiscountPaise: toPaise(maxDiscount),
  // The last minute of that day in the city.
  endsAt: localToUtc(`${endsOn}T23:59`),
});
