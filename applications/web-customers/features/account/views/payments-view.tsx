import Link from "next/link";
import { Badge, Card, EmptyState, Pagination, Price, buttonVariants } from "@car-rentals/ui";
import type { PaymentsState } from "../hooks/use-payments";

export function PaymentsView({ listRef, payments, total, page, pageCount, pageSize, getPageHref }: Omit<PaymentsState, "status">) {
  if (payments.length === 0) {
    return (
      <EmptyState
        title="You haven't paid for anything yet"
        description="Payments, refunds and deposits appear here."
        action={
          <Link href="/" className={buttonVariants()}>
            Find a car
          </Link>
        }
      />
    );
  }
  return (
    <section ref={listRef} aria-label="Payments" className="flex max-w-3xl scroll-mt-24 flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {payments.map(({ id, bookingId, modeLabel, when, time, amount, state, refundNote, deposit }) => (
          <Card key={id} as="li" interactive className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h4">
                <Link href={`/bookings/${bookingId}`} className="after:absolute after:inset-0">
                  {modeLabel}
                </Link>
              </h2>
              <Price amount={amount} size="sm" />
            </div>
            <p className="text-small text-muted-foreground">
              For {when}
              <br />
              Payment on {time}
            </p>
            <p className="flex flex-wrap items-center gap-2">
              <Badge tone={state.tone}>{state.label}</Badge>
              {refundNote}
            </p>
            {deposit && (
              <p className="flex flex-wrap items-center gap-2 text-small">
                <span>
                  Includes a deposit of <Price amount={deposit.amount} size="sm" />
                </span>
                <Badge tone={deposit.state.tone}>{deposit.state.label}</Badge>
              </p>
            )}
          </Card>
        ))}
      </ul>
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}
