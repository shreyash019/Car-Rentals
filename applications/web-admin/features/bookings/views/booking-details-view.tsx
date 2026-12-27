import type { ReactNode } from "react";
import Link from "next/link";
import { Alert, Badge, Card, Price, PriceBreakdown, Timeline } from "@car-rentals/ui";
import type { Booking } from "../hooks/use-booking";

type BookingDetailsViewProps = {
  booking: Booking;
  facts: ReactNode;
  /** Of a self-drive car. */
  carRecords: ReactNode;
  /** Only while it can be cancelled. */
  cancel?: ReactNode;
};

export function BookingDetailsView({ booking, facts, carRecords, cancel }: BookingDetailsViewProps) {
  const { id, modeLabel, state, customer, partner, price, payments, deposit, timeline, cancelNote } = booking;
  return (
    <div className="grid items-start gap-gutter xl:grid-cols-2">
      <div className="flex flex-col gap-gutter">
        <Card as="section" aria-labelledby="booking">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="booking" className="text-h3">
              {modeLabel}
            </h2>
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p className="font-mono text-small text-muted-foreground">{id}</p>
          {cancelNote && (
            <Alert tone="neutral" title="Why it was cancelled">
              {cancelNote}
            </Alert>
          )}
          {facts}
          {carRecords}
          {cancel}
        </Card>
        <Card as="section" aria-labelledby="people">
          <h2 id="people" className="text-h3">
            Customer and partner
          </h2>
          <p>
            <Link href={customer.href} className="link">
              {customer.name}
            </Link>
            <span className="block text-small break-words text-muted-foreground">
              Customer · {customer.phone} · {customer.email}
            </span>
          </p>
          {partner && (
            <p>
              <Link href={partner.href} className="link">
                {partner.name}
              </Link>
              <span className="block text-small text-muted-foreground">Partner</span>
            </p>
          )}
        </Card>
      </div>
      <div className="flex flex-col gap-gutter">
        <Card as="section" aria-labelledby="money">
          <h2 id="money" className="text-h3">
            Price and payments
          </h2>
          <PriceBreakdown lines={price.lines} total={price.total} />
          {payments.length === 0 && <p className="text-muted-foreground">Nothing was paid yet.</p>}
          {payments.map((payment) => (
            <MoneyLineView key={payment.id} {...payment} />
          ))}
          {deposit && <MoneyLineView label="Deposit" {...deposit} />}
          {deposit?.result && <PriceBreakdown lines={deposit.result.lines} total={deposit.result.total} totalLabel={deposit.result.totalLabel} className="border-t border-border pt-4" />}
        </Card>
        <Card as="section" aria-labelledby="history">
          <h2 id="history" className="text-h3">
            What happened
          </h2>
          <Timeline items={timeline.map(({ isCurrent, ...entry }) => ({ ...entry, status: isCurrent ? "current" : "complete" }))} />
        </Card>
      </div>
    </div>
  );
}

type MoneyLineViewProps = { label: string; amount: number; refunded: number; state: { label: string; tone: Booking["state"]["tone"] } };

function MoneyLineView({ label, amount, refunded, state }: MoneyLineViewProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>
        {label}: <Price amount={amount} size="sm" />
        {refunded > 0 && (
          <span className="block text-small text-muted-foreground">
            Paid back: <Price amount={refunded} size="sm" />
          </span>
        )}
      </span>
      <Badge tone={state.tone}>{state.label}</Badge>
    </div>
  );
}
