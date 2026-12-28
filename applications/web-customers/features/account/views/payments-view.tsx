import Link from "next/link";
import { Badge, EmptyState, Pagination, Price, buttonVariants } from "@car-rentals/ui";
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
    <section ref={listRef} aria-label="Payments" className="flex max-w-3xl scroll-mt-8 flex-col gap-4">
      <ul className="-mx-3 divide-y divide-border border-y border-border">
        {payments.map(({ id, bookingId, modeLabel, when, time, amount, state, refundNote, deposit }) => (
          <li key={id} className="relative flex flex-col gap-1 px-3 py-4 hover:bg-muted/50">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-body font-semibold">
                <Link href={`/bookings/${bookingId}`} className="after:absolute after:inset-0">
                  {modeLabel}
                </Link>
              </h2>
              <Price amount={amount} size="sm" />
            </div>
            <div className="flex items-end justify-between gap-3">
              <p className="text-small text-muted-foreground">
                For {when}
                <br />
                Payment on {time}
              </p>
              <Badge tone={state.tone} className="shrink-0">{state.label}</Badge>
            </div>
            {refundNote && <p className="text-small">{refundNote}</p>}
            {deposit && (
              <p className="flex flex-wrap items-center justify-between gap-2 text-small">
                <span>
                  Includes a deposit of <Price amount={deposit.amount} size="sm" />
                </span>
                <Badge tone={deposit.state.tone}>{deposit.state.label}</Badge>
              </p>
            )}
          </li>
        ))}
      </ul>
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}
