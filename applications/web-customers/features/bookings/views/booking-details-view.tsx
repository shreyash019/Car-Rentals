import type { ReactNode } from "react";
import Link from "next/link";
import type { BookingDetailsView as Booking } from "@car-rentals/core";
import { Badge, Card, Price, PriceBreakdown, Timeline, buttonVariants } from "@car-rentals/ui";
import { CarRecordsView } from "@car-rentals/web-kit/views";
import { DepositResultView } from "./deposit-result-view";

type BookingDetailsViewProps = {
  booking: Booking;
  facts: ReactNode;
  /** Buttons to change the booking, when that is possible. */
  extend?: ReactNode;
  cancel?: ReactNode;
};

export function BookingDetailsView({ booking, facts, extend, cancel }: BookingDetailsViewProps) {
  const { id, modeLabel, state, message, when, price, priceNote, payment, extraPayment, deposit, carRecords, timeline, checkout, toPay, canFollow } = booking;
  const canPay = checkout === "READY" || checkout === "FAILED";
  return (
    <div className="grid items-start gap-gutter lg:grid-cols-2">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h3">{modeLabel}</h2>
          <Badge tone={state.tone}>{state.label}</Badge>
        </div>
        <p className="text-small text-muted-foreground">
          {when} · <span className="font-mono">{id}</span>
        </p>
        <p>{message}</p>
        {facts}
        <PriceBreakdown lines={price.lines} total={price.total} note={priceNote} className="border-t border-border pt-4" />
        {payment && (
          <p className="flex flex-wrap items-center justify-between gap-2">
            {payment.label} <Badge tone={payment.state.tone}>{payment.state.label}</Badge>
          </p>
        )}
        {extraPayment && (
          <p className="flex flex-wrap items-center justify-between gap-2">
            {extraPayment.label} <Badge tone={extraPayment.state.tone}>{extraPayment.state.label}</Badge>
          </p>
        )}
        {deposit?.result && <DepositResultView state={deposit.state} result={deposit.result} />}
        {deposit && !deposit.result && (
          <p className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Deposit of <Price amount={deposit.amount} size="sm" />
            </span>
            <Badge tone={deposit.state.tone}>{deposit.state.label}</Badge>
          </p>
        )}
        <CarRecordsView records={carRecords} />
        <div className="flex flex-wrap gap-3">
          {canFollow && (
            <Link href={`/bookings/${id}/track`} className={buttonVariants()}>
              Follow your trip
            </Link>
          )}
          {canPay && (
            <Link href={`/checkout/${id}`} className={buttonVariants()}>
              Pay {toPay}
            </Link>
          )}
          {checkout === "PAID" && (
            <Link href={`/bookings/${id}/receipt`} className={buttonVariants({ variant: "outline" })}>
              See the receipt
            </Link>
          )}
        </div>
        {extend}
        {cancel}
        <Link href={`/account/problems/new?booking=${id}`} className="link self-start">
          Report a problem
        </Link>
      </Card>
      <Card as="section" aria-labelledby="history">
        <h2 id="history" className="text-h3">
          What has happened
        </h2>
        <Timeline items={timeline.map(({ isCurrent, ...entry }) => ({ ...entry, status: isCurrent ? "current" : "complete" }))} />
      </Card>
    </div>
  );
}
