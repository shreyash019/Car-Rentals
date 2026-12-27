import Link from "next/link";
import type { BookingTab } from "@car-rentals/core";
import { EmptyState, Pagination, Select, Tabs } from "@car-rentals/ui";
import type { BookingListState } from "../hooks/use-booking-list";
import { BookingCards } from "./booking-cards";

const EMPTY: Record<BookingTab, { title: string; description: string }> = {
  active: { title: "No car is on the road right now", description: "Trips and rentals appear here from the start until the car is back." },
  upcoming: { title: "You have no upcoming bookings", description: "Bookings appear here as soon as a customer has paid." },
  past: { title: "You have no past bookings", description: "Finished and cancelled bookings appear here." },
};

export function BookingListView({ listRef, hasBookings, bookings, total, page, pageCount, pageSize, getPageHref, tab, tabs, onTab, mode, modeOptions, onMode }: Omit<BookingListState, "status">) {
  if (!hasBookings) {
    return <EmptyState title="You have no bookings yet" description="Bookings of your cars appear here as soon as a customer has paid." />;
  }
  const list =
    bookings.length > 0 ? (
      <div className="flex flex-col gap-4">
        <BookingCards bookings={bookings} />
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
      </div>
    ) : (
      <EmptyState role="status" {...EMPTY[tab]} />
    );
  return (
    <section ref={listRef} aria-label="Bookings" className="flex max-w-3xl scroll-mt-24 flex-col gap-4">
      <Select label="Show" options={modeOptions} value={mode} onChange={(event) => onMode(event.target.value)} className="sm:max-w-60" />
      <Tabs label="When" items={tabs.map(({ value, label }) => ({ value, label, content: list }))} value={tab} onValueChange={onTab} />
    </section>
  );
}
