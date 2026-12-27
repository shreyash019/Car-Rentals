import Link from "next/link";
import { Badge, DataTable, EmptyState, Pagination, Price, StatCard } from "@car-rentals/ui";
import type { EarningsState } from "../hooks/use-earnings";

export function EarningsView({ fee, next, paid, payouts, earnings, listRef, total, page, pageCount, pageSize, getPageHref }: Omit<EarningsState, "status">) {
  if (total === 0) {
    return <EmptyState title="You haven't earned anything yet" description="A booking counts when it is finished and everything is paid. We pay every Monday for the week before." />;
  }
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Next payout" value={next ? <Price amount={next.amount} /> : "Nothing yet"} hint={next ? `On ${next.payDate}` : "Finish a booking this week to earn"} />
        <StatCard label="Paid so far" value={<Price amount={paid} />} hint="Sample payouts, no real money" />
      </div>
      <p className="text-muted-foreground">
        The platform keeps {fee} of the price without tax. Charges for a late return, fuel and damage are yours.
      </p>
      <section aria-labelledby="payouts" className="flex flex-col gap-4">
        <h2 id="payouts" className="text-h3">
          Payouts
        </h2>
        <DataTable
          caption="Payouts"
          data={payouts}
          getRowId={(payout) => payout.id}
          columns={[
            { id: "week", header: "Week", accessor: "week" },
            { id: "date", header: "Paid on", accessor: "payDate" },
            { id: "state", header: "Status", cell: ({ state }) => <Badge tone={state.tone}>{state.label}</Badge> },
            { id: "amount", header: "Amount", align: "right", cell: ({ amount }) => <Price amount={amount} size="sm" /> },
          ]}
        />
      </section>
      <section ref={listRef} aria-labelledby="earnings" className="flex scroll-mt-24 flex-col gap-4">
        <h2 id="earnings" className="text-h3">
          Earnings by booking
        </h2>
        <DataTable
          caption="Earnings by booking"
          data={earnings}
          getRowId={(earning) => earning.bookingId}
          columns={[
            {
              id: "booking",
              header: "Booking",
              cell: ({ bookingId, modeLabel }) => (
                <Link href={`/bookings/${bookingId}`} className="link">
                  {modeLabel}
                </Link>
              ),
            },
            { id: "car", header: "Car", accessor: "car" },
            { id: "date", header: "Earned on", accessor: "date" },
            { id: "amount", header: "You get", align: "right", cell: ({ amount }) => <Price amount={amount} size="sm" /> },
          ]}
        />
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
      </section>
    </>
  );
}
