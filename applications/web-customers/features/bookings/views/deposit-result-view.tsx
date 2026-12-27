import type { BookingDetailsView } from "@car-rentals/core";
import { Badge, PriceBreakdown } from "@car-rentals/ui";

type Deposit = NonNullable<BookingDetailsView["deposit"]>;
type DepositResultViewProps = { state: Deposit["state"]; result: NonNullable<Deposit["result"]> };

/** What was taken from the deposit after the car was checked. */
export function DepositResultView({ state, result }: DepositResultViewProps) {
  return (
    <section aria-labelledby="deposit" className="flex flex-col gap-4 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="deposit" className="text-h4">
          Your deposit
        </h3>
        <Badge tone={state.tone}>{state.label}</Badge>
      </div>
      <PriceBreakdown {...result} />
    </section>
  );
}
