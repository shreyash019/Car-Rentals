import Link from "next/link";
import type { BookingSummaryView, BookingTab } from "@car-rentals/core";
import { Badge, Card, EmptyState, Pagination, Price, Select, Skeleton, Tabs, buttonVariants } from "@car-rentals/ui";
import type { BookingListState } from "../hooks/use-booking-list";

type BookingListViewProps = Omit<BookingListState, "status">;

const EMPTY: Record<BookingTab, { title: string; description: string }> = {
  active: { title: "Nothing is going on right now", description: "Trips and rentals appear here from the start until everything is done and paid." },
  upcoming: { title: "You have no upcoming bookings", description: "Bookings appear here as soon as you keep a car." },
  past: { title: "You have no past bookings", description: "Finished and cancelled bookings appear here." },
};

export function BookingListView({ listRef, hasBookings, bookings, total, page, pageCount, pageSize, getPageHref, tab, tabs, onTab, mode, modeOptions, onMode }: BookingListViewProps) {
  const findCar = (
    <Link href="/" className={buttonVariants()}>
      Find a car
    </Link>
  );
  if (!hasBookings) {
    return <EmptyState title="You have no bookings yet" description="Take a cab, book a car with a driver, or drive yourself." action={findCar} />;
  }
  const list =
    bookings.length > 0 ? (
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-4">
          {bookings.map((booking) => (
            <BookingItem key={booking.id} {...booking} />
          ))}
        </ul>
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
      </div>
    ) : (
      <EmptyState role="status" {...EMPTY[tab]} action={findCar} />
    );
  return (
    <section ref={listRef} aria-label="Bookings" className="flex max-w-3xl scroll-mt-24 flex-col gap-4">
      <Select label="Show" options={modeOptions} value={mode} onChange={(event) => onMode(event.target.value)} className="sm:max-w-60" />
      <Tabs label="When" items={tabs.map(({ value, label }) => ({ value, label, content: list }))} value={tab} onValueChange={onTab} />
    </section>
  );
}

function BookingItem({ id, modeLabel, state, when, where, total, needsPayment }: BookingSummaryView) {
  return (
    <Card as="li" interactive className="gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-h4">
          <Link href={`/bookings/${id}`} className="after:absolute after:inset-0">
            {modeLabel}
          </Link>
        </h2>
        <div className="flex flex-wrap gap-2">
          {needsPayment && <Badge tone="warning">Payment open</Badge>}
          <Badge tone={state.tone}>{state.label}</Badge>
        </div>
      </div>
      <p>{where}</p>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="text-small text-muted-foreground">{when}</p>
        <Price amount={total} size="sm" />
      </div>
    </Card>
  );
}

export function BookingListSkeleton() {
  return (
    <div role="status" className="flex max-w-3xl flex-col gap-4">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-16 sm:max-w-60" />
      <Skeleton className="h-10" />
      {["a", "b", "c"].map((id) => (
        <Card key={id} className="gap-3">
          <Skeleton className="h-7 w-40" />
          <Skeleton />
          <Skeleton className="w-2/3" />
        </Card>
      ))}
    </div>
  );
}
