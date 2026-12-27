import type { ReactNode } from "react";
import Link from "next/link";
import { Badge, DataTable, EmptyState, Pagination, Select, Tabs } from "@car-rentals/ui";
import type { BookingListState } from "../hooks/use-booking-list";

/** Three columns only fit on a phone with less space between them, and when each is as wide as its content needs. */
const CELLS = { table: "table-auto sm:table-fixed", th: "px-2 sm:px-4", td: "px-2 sm:px-4 break-words" };

type BookingListViewProps = Omit<BookingListState, "status" | "q" | "onSearch"> & { search: ReactNode };

export function BookingListView({ listRef, search, bookings, total, page, pageCount, pageSize, getPageHref, tab, tabs, onTab, mode, modeOptions, onMode }: BookingListViewProps) {
  const list =
    bookings.length > 0 ? (
      <div className="flex flex-col gap-4">
        <DataTable
          caption="Bookings"
          classNames={CELLS}
          data={bookings}
          getRowId={(booking) => booking.id}
          columns={[
            {
              id: "booking",
              header: "Booking",
              width: "44%",
              cell: ({ href, modeLabel, when, where }) => (
                <>
                  <Link href={href} className="link">
                    {modeLabel}
                  </Link>
                  <span className="block text-small text-muted-foreground">
                    {where}
                    <br />
                    {when}
                  </span>
                </>
              ),
            },
            { id: "customer", header: "Customer", width: "24%", accessor: "customer" },
            { id: "state", header: "Status", width: "32%", cell: ({ state }) => <Badge tone={state.tone}>{state.label}</Badge> },
          ]}
        />
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
      </div>
    ) : (
      <EmptyState role="status" title="There are no bookings here" description="Look at another tab, or change the search." />
    );
  return (
    <section ref={listRef} aria-label="Bookings" className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        {search}
        <Select label="Show" options={modeOptions} value={mode} onChange={(event) => onMode(event.target.value)} className="sm:w-52" />
      </div>
      <Tabs label="When" items={tabs.map(({ value, label }) => ({ value, label, content: list }))} value={tab} onValueChange={onTab} />
    </section>
  );
}
