import Link from "next/link";
import { Card, EmptyState, Pagination, Select, Skeleton, buttonVariants } from "@car-rentals/ui";
import type { CarsState } from "../hooks/use-cars";
import { CarCards } from "./car-cards";

const FILTERS = "grid grid-cols-2 items-start gap-4 md:grid-cols-3 lg:grid-cols-5";

export function CarListView({ listRef, when, hasCars, cars, total, page, pageCount, pageSize, filters, noFiltersHref, getPageHref }: Omit<CarsState, "status">) {
  if (!hasCars) {
    return (
      <EmptyState
        role="status"
        title="No free cars for these times"
        description="A centre may be closed when you want to collect or return the car. Try other times, or choose “Any centre”."
      />
    );
  }
  return (
    <section ref={listRef} aria-labelledby="cars" className="flex scroll-mt-24 flex-col gap-4">
      <h2 id="cars">{when ? "Free cars" : "All cars"}</h2>
      {total > 0 && (
        <p role="status" className="text-muted-foreground">
          {when ? `${total} free: ${when}` : `${total} cars. Choose a pick-up and return time to see which are free.`}
        </p>
      )}
      <div role="group" aria-label="Filters" className={FILTERS}>
        {filters.map(({ label, options, value, onChange }) => (
          <Select key={label} label={label} options={options} value={value} onChange={(event) => onChange(event.target.value)} className="last:col-span-2 md:last:col-span-1" />
        ))}
      </div>
      {total > 0 ? (
        <CarCards cars={cars} />
      ) : (
        <EmptyState
          role="status"
          title="No car matches your filters"
          description="Remove a filter to see more cars."
          action={
            <Link href={noFiltersHref} className={buttonVariants()}>
              Remove all filters
            </Link>
          }
        />
      )}
      {pageCount > 1 && (
        <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />
      )}
    </section>
  );
}

export function CarListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-5 w-64" />
      <div className={FILTERS}>
        {["a", "b", "c", "d", "e"].map((id) => (
          <Skeleton key={id} className="h-16" />
        ))}
      </div>
      <div className="auto-grid">
        {["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => (
          <Card key={id}>
            <Skeleton className="h-7 w-32" />
            <Skeleton />
            <Skeleton className="w-24" />
            <Skeleton className="h-8" />
          </Card>
        ))}
      </div>
    </div>
  );
}
