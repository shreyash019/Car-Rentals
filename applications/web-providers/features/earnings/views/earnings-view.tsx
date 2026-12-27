import Link from "next/link";
import { Badge, DataTable, EmptyState, Pagination, Price, StatCard } from "@car-rentals/ui";
import type { EarningsList } from "../hooks/use-earnings-page";

/** Four columns only fit on a phone with less space between them. */
const CELLS = { th: "px-2 sm:px-4", td: "px-2 sm:px-4" };

type EarningsViewProps = EarningsList & {
  /** Who keeps and pays what. */
  note: string;
  emptyNote: string;
};

export function EarningsView({ note, emptyNote, next, paid, payouts, earnings, listRef, total, page, pageCount, pageSize, getPageHref }: EarningsViewProps) {
  if (total === 0) {
    return <EmptyState title="You haven't earned anything yet" description={emptyNote} />;
  }
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Next payout" value={next ? <Price amount={next.amount} /> : "Nothing yet"} hint={next ? `On ${next.payDate}` : "Finish a booking this week to earn"} />
        <StatCard label="Paid so far" value={<Price amount={paid} />} hint="Sample payouts, no real money" />
      </div>
      <p className="text-muted-foreground">{note}</p>
      <section aria-labelledby="payouts" className="flex flex-col gap-4">
        <h2 id="payouts" className="text-h3">
          Payouts
        </h2>
        <DataTable
          caption="Payouts"
          classNames={CELLS}
          data={payouts}
          getRowId={(payout) => payout.id}
          columns={[
            { id: "week", header: "Week", width: "26%", accessor: "week" },
            { id: "date", header: "Paid on", width: "22%", accessor: "payDate" },
            { id: "state", header: "Status", width: "24%", cell: ({ state }) => <Badge tone={state.tone}>{state.label}</Badge> },
            { id: "amount", header: "Amount", width: "28%", align: "right", cell: ({ amount }) => <Price amount={amount} size="sm" /> },
          ]}
        />
      </section>
      <section ref={listRef} aria-labelledby="earnings" className="flex scroll-mt-24 flex-col gap-4">
        <h2 id="earnings" className="text-h3">
          Earnings by booking
        </h2>
        <DataTable
          caption="Earnings by booking"
          classNames={CELLS}
          data={earnings}
          getRowId={(earning) => earning.bookingId}
          columns={[
            {
              id: "booking",
              header: "Booking",
              width: "22%",
              cell: ({ href, modeLabel }) => (
                <Link href={href} className="link">
                  {modeLabel}
                </Link>
              ),
            },
            { id: "car", header: "Car", width: "28%", accessor: "car" },
            { id: "date", header: "Earned on", width: "22%", accessor: "date" },
            { id: "amount", header: "You get", width: "28%", align: "right", cell: ({ amount }) => <Price amount={amount} size="sm" /> },
          ]}
        />
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
      </section>
    </>
  );
}
