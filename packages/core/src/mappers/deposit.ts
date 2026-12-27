import type { BookingState, Deposit, ExtraChargeReason } from "@car-rentals/contracts";
import { formatPaise, paiseToRupees } from "./money";
import type { PriceView } from "./price";
import { DEPOSIT_STATE_VIEWS, type StateView } from "./state";

const CHARGE_LABELS: Record<ExtraChargeReason, string> = {
  LATE_RETURN: "Late return",
  DAMAGE: "Damage",
  MISSING_FUEL: "Missing fuel",
};

/** What happens to the deposit, for before the car is returned. */
export function toDepositNote(depositPaise: number, deductionPaise: number): string {
  const back = "back if you return the car on time, undamaged and with the same fuel.";
  if (deductionPaise === 0) return `You get the whole ${formatPaise(depositPaise)} deposit ${back}`;
  return `You get ${formatPaise(depositPaise - deductionPaise)} of the ${formatPaise(depositPaise)} deposit ${back} ${formatPaise(deductionPaise)} is always kept.`;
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
            ...extraCharges.map((c) => minus(c.reason, CHARGE_LABELS[c.reason], c.amountPaise)),
          ],
          total: paiseToRupees(toDepositRest(deposit)),
          totalLabel: "You get back",
        }
      : undefined,
  };
}
