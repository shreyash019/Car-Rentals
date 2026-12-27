import type { BookingState, Deposit, ExtraCharge, ExtraChargeReason, ReturnFees } from "@car-rentals/contracts";
import { formatPaise, paiseToRupees } from "./money";
import type { PriceView } from "./price";
import { DEPOSIT_STATE_VIEWS, type StateView } from "./state";

const CHARGE_LABELS: Record<ExtraChargeReason, string> = {
  LATE_RETURN: "Late return",
  DAMAGE: "Damage",
  MISSING_FUEL: "Missing fuel",
};

/** What a late return and missing fuel cost. Empty when both are free. */
export function toReturnFeesNote({ latePerDayPaise, fuelPerEighthPaise }: ReturnFees): string {
  return [
    ...(latePerDayPaise > 0 ? [`A late return costs ${formatPaise(latePerDayPaise)} for each day that has started.`] : []),
    ...(fuelPerEighthPaise > 0 ? [`Missing fuel costs ${formatPaise(fuelPerEighthPaise)} for each eighth of a tank.`] : []),
  ].join(" ");
}

/** What happens to the deposit, for before the car is returned. */
export function toDepositNote(depositPaise: number, deductionPaise: number, fees: ReturnFees): string {
  const back = "back if you return the car on time, undamaged and with the same fuel.";
  const refund =
    deductionPaise === 0
      ? `You get the whole ${formatPaise(depositPaise)} deposit ${back}`
      : `You get ${formatPaise(depositPaise - deductionPaise)} of the ${formatPaise(depositPaise)} deposit ${back} ${formatPaise(deductionPaise)} is always kept.`;
  return [refund, toReturnFeesNote(fees)].filter(Boolean).join(" ");
}

const CHARGE_UNITS: Partial<Record<ExtraChargeReason, [one: string, many: string]>> = {
  LATE_RETURN: ["day", "days"],
  MISSING_FUEL: ["eighth of a tank", "eighths of a tank"],
};

/** How a charge was worked out, or what is damaged. */
function toChargeDetail({ reason, amountPaise, quantity, unitPricePaise, note }: ExtraCharge): string | undefined {
  const unit = CHARGE_UNITS[reason];
  if (!unit || quantity === undefined || unitPricePaise === undefined) return note;
  const detail = `${quantity} ${unit[quantity === 1 ? 0 : 1]} × ${formatPaise(unitPricePaise)}`;
  return amountPaise < quantity * unitPricePaise ? `${detail}, but never more than the deposit` : detail;
}

/** What the backend still sends back, or has sent. */
export const toDepositRest = (d: Deposit) => d.amountPaise - d.deductionPaise - d.extraChargesPaise;

export type DepositView = {
  state: StateView;
  amount: number;
  deduction: number;
  extraCharges: number;
  refunded: number;
  /** Everything that was taken off. Only after the inspection. */
  result?: PriceView & { totalLabel: string };
};

const INSPECTED: ReadonlySet<BookingState> = new Set(["INSPECTED", "COMPLETED"]);

export function toDepositView(deposit: Deposit, bookingState: BookingState): DepositView {
  const { state, amountPaise, deductionPaise, extraCharges, extraChargesPaise, refundedPaise } = deposit;
  const minus = (id: string, label: string, paise: number) => ({ id, label, amount: -paiseToRupees(paise) });
  return {
    state: DEPOSIT_STATE_VIEWS[state],
    amount: paiseToRupees(amountPaise),
    deduction: paiseToRupees(deductionPaise),
    extraCharges: paiseToRupees(extraChargesPaise),
    refunded: paiseToRupees(refundedPaise),
    result: INSPECTED.has(bookingState)
      ? {
          lines: [
            { id: "DEPOSIT", label: "Security deposit", amount: paiseToRupees(amountPaise) },
            ...(deductionPaise > 0 ? [minus("DEDUCTION", "Agreed deduction", deductionPaise)] : []),
            ...extraCharges.map((c) => ({ ...minus(c.reason, CHARGE_LABELS[c.reason], c.amountPaise), detail: toChargeDetail(c) })),
          ],
          total: paiseToRupees(toDepositRest(deposit)),
          totalLabel: "You get back",
        }
      : undefined,
  };
}
