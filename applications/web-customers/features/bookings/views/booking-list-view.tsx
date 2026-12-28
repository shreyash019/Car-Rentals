import Link from "next/link";
import type { BookingSummaryView, BookingTab } from "@car-rentals/core";
import { Badge, Card, CarIllustration, EmptyState, Pagination, Price, Select, Skeleton, Tabs, buttonVariants, cn } from "@car-rentals/ui";
import type { BookingListState } from "../hooks/use-booking-list";

type BookingListViewProps = Omit<BookingListState, "status" | "needsYou">;

const EMPTY: Record<BookingTab, { title: string; description: string }> = {
  active: { title: "Nothing is going on right now", description: "Trips and rentals appear here from the start until everything is done and paid." },
  upcoming: { title: "You have no upcoming bookings", description: "Bookings appear here as soon as you keep a car." },
  past: { title: "You have no past bookings", description: "Finished and cancelled bookings appear here." },
};

/** From 640px, the filter and the tabs share one line. */
const FILTER = "sm:absolute sm:end-0 sm:top-0 sm:w-56";
const TABS = "sm:pt-7.5";
const ITEM = "flex-row items-center gap-4 [--card-p:0.75rem] sm:[--card-p:1rem]";

export function BookingListView({ listRef, hasBookings, bookings, total, page, pageCount, pageSize, getPageHref, tab, tabs, onTab, mode, modeOptions, onMode }: BookingListViewProps) {
  const findCar = (
    <Link href="/" className={buttonVariants()}>
      Find a car
    </Link>
  );
  if (!hasBookings) {
    return <EmptyState icon={<CarIllustration type="SEDAN" className="fx-slide-in-left w-32" />} classNames={{ icon: "bg-transparent" }} title="You have no bookings yet" description="Take a cab, book a car with a driver, or drive yourself." action={findCar} />;
  }
  const list =
    bookings.length > 0 ? (
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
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
    <section ref={listRef} aria-label="Bookings" className="relative flex max-w-4xl scroll-mt-8 flex-col gap-4">
      <Select label="Show" options={modeOptions} value={mode} onChange={(event) => onMode(event.target.value)} className={FILTER} />
      <Tabs label="When" items={tabs.map(({ value, label }) => ({ value, label, content: list }))} value={tab} onValueChange={onTab} className={TABS} />
    </section>
  );
}

function BookingItem({ id, modeLabel, carType, state, when, where, total, needsPayment }: BookingSummaryView) {
  return (
    <Card as="li" interactive className={cn("fx-car-roll", ITEM)}>
      <span className="w-20 shrink-0 sm:w-28">{carType && <CarIllustration type={carType} />}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-h3">
            <Link href={`/bookings/${id}`} className="after:absolute after:inset-0">
              {modeLabel}
            </Link>
          </h2>
          <Price amount={total} size="sm" className="shrink-0" />
        </div>
        <p className="text-small">{where}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-small text-balance text-muted-foreground">{when}</p>
          <div className="flex flex-wrap gap-2">
            {needsPayment && <Badge tone="warning">Payment open</Badge>}
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function BookingListSkeleton() {
  return (
    <div role="status" className="flex max-w-4xl flex-col gap-6">
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-6 w-60" />
      </div>
      <div className="relative flex flex-col gap-4">
        <Skeleton className={cn("h-16", FILTER)} />
        <Skeleton className="h-10 sm:mt-7.5 sm:w-80" />
        <div className="flex flex-col gap-3">
          {["a", "b", "c", "d"].map((id) => (
            <Card key={id} className={ITEM}>
              <Skeleton className="h-10 w-20 shrink-0 sm:w-28" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="w-2/3" />
                <Skeleton className="w-1/2" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
