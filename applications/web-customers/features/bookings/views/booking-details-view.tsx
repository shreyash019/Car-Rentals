import type { ReactNode } from "react";
import Link from "next/link";
import type { BookingDetailsView } from "@car-rentals/core";
import { Badge, CarIllustration, Price, PriceBreakdown, Timeline, buttonVariants } from "@car-rentals/ui";
import type { NextStep } from "../hooks/use-booking-details";
import { DepositResultView } from "./deposit-result-view";

/** Where the booking stands, what happens next, and what was booked. */
export function BookingStatusView({ id, modeLabel, carType, state, message, when, facts }: Omit<BookingDetailsView, "facts"> & { facts: ReactNode }) {
  return (
    <section aria-labelledby="booking" className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        {carType && <CarIllustration type={carType} className="w-24 shrink-0 sm:w-32" />}
        <div className="flex min-w-0 flex-col items-start gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id="booking" className="text-h3">
              {modeLabel}
            </h2>
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p className="text-small text-balance text-muted-foreground">
            {when} · <span className="font-mono">{id}</span>
          </p>
        </div>
      </div>
      <p>{message}</p>
      <div className="border-t border-border pt-4">{facts}</div>
    </section>
  );
}

export function BookingHistoryView({ timeline }: Pick<BookingDetailsView, "timeline">) {
  return (
    <section aria-labelledby="history" className="flex flex-col gap-4 border-t border-border pt-6">
      <h2 id="history" className="text-h3">
        What has happened
      </h2>
      <Timeline items={timeline.map(({ isCurrent, ...entry }) => ({ ...entry, status: isCurrent ? "current" : "complete" }))} />
    </section>
  );
}

const LINE = "flex flex-wrap items-center justify-between gap-2 text-small";

type BookingPriceViewProps = {
  booking: BookingDetailsView;
  /** Buttons to change the booking, when that is possible. */
  extend?: ReactNode;
  cancel?: ReactNode;
};

/** What it costs, what was paid, and everything the customer can change. */
export function BookingPriceView({ booking, extend, cancel }: BookingPriceViewProps) {
  const { id, price, priceNote, payment, extraPayment, deposit, checkout } = booking;
  return (
    <>
      <PriceBreakdown lines={price.lines} total={price.total} note={priceNote} />
      {[payment, extraPayment].map(
        (paid) =>
          paid && (
            <p key={paid.id} className={LINE}>
              {paid.label} <Badge tone={paid.state.tone}>{paid.state.label}</Badge>
            </p>
          ),
      )}
      {deposit?.result && <DepositResultView state={deposit.state} result={deposit.result} />}
      {deposit && !deposit.result && (
        <p className={LINE}>
          <span>
            Deposit of <Price amount={deposit.amount} size="sm" />
          </span>
          <Badge tone={deposit.state.tone}>{deposit.state.label}</Badge>
        </p>
      )}
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        {checkout === "PAID" && (
          <Link href={`/bookings/${id}/receipt`} className={buttonVariants({ variant: "outline", fullWidth: true })}>
            See the receipt
          </Link>
        )}
        {extend}
        {cancel}
        <Link href={`/account/problems/new?booking=${id}`} className="link self-start text-small">
          Report a problem
        </Link>
      </div>
    </>
  );
}

export function NextStepAction({ href, label }: NextStep) {
  return (
    <Link href={href} className={buttonVariants({ size: "lg", fullWidth: true })}>
      {label}
    </Link>
  );
}
