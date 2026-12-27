import Link from "next/link";
import type { BookingTab } from "@car-rentals/core";
import { EmptyState, Pagination, Tabs } from "@car-rentals/ui";
import type { DriverTripListState } from "../hooks/use-driver-trip-list";
import { TripCards } from "./trip-cards";

const EMPTY: Record<BookingTab, { title: string; description: string }> = {
  active: { title: "You have no trip right now", description: "A trip appears here as soon as you accept it." },
  upcoming: { title: "Nothing is planned", description: "Hourly trips appear here before they start." },
  past: { title: "You have no past trips", description: "Finished and cancelled trips appear here." },
};

export function DriverTripListView({ listRef, hasTrips, trips, total, page, pageCount, pageSize, getPageHref, tab, tabs, onTab }: Omit<DriverTripListState, "status">) {
  if (!hasTrips) return <EmptyState title="You have no trips yet" description="Go online on the start page to get your first one." />;
  const list =
    trips.length > 0 ? (
      <div className="flex flex-col gap-4">
        <TripCards trips={trips} />
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
      </div>
    ) : (
      <EmptyState role="status" {...EMPTY[tab]} />
    );
  return (
    <section ref={listRef} aria-label="Trips" className="flex max-w-2xl scroll-mt-24 flex-col gap-4">
      <Tabs label="When" items={tabs.map(({ value, label }) => ({ value, label, content: list }))} value={tab} onValueChange={onTab} />
    </section>
  );
}
