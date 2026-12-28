import type { ReactNode } from "react";
import Link from "next/link";
import type { PayeeView } from "@car-rentals/core";
import { Badge, DataTable, EmptyState, Pagination, Price } from "@car-rentals/ui";
import { PayeeTableView } from "@car-rentals/web-kit/views";
import type { EarningsList } from "../hooks/use-earnings-page";

/** Four columns only fit on a phone with less space between them. */
const CELLS = { th: "px-2 sm:px-4", td: "px-2 sm:px-4" };

type EarningsViewProps = EarningsList & {
  /** Numbers and charts. */
  money: ReactNode;
  /** Who keeps and pays what. */
  note: string;
  emptyNote: string;
  /** What a partner pays to the drivers. */
  drivers?: PayeeView[];
};

export function EarningsView({ money, note, emptyNote, drivers = [], payouts, earnings, listRef, total, page, pageCount, pageSize, getPageHref }: EarningsViewProps) {
  if (total === 0 && drivers.length === 0) {
    return <EmptyState title="You haven't earned anything yet" description={emptyNote} />;
  }
  return (
    <>
      {money}
      <p className="text-muted-foreground">{note}</p>
      {drivers.length > 0 && (
        <section aria-labelledby="drivers" className="flex flex-col gap-4">
          <h2 id="drivers" className="text-h3">
            Pay for your drivers
          </h2>
          <p className="text-muted-foreground">A trip counts for the driver as soon as it is finished, even if the customer hasn&apos;t paid yet.</p>
          <PayeeTableView caption="Pay for your drivers" who="Driver" payees={drivers} />
        </section>
      )}
      <section aria-labelledby="payouts" className="flex flex-col gap-4">
        <h2 id="payouts" className="text-h3">
          Payouts to you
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
      <section ref={listRef} aria-labelledby="earnings" className="flex scroll-mt-8 flex-col gap-4">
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
