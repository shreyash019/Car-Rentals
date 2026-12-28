import Link from "next/link";
import { Card, CardMedia, EmptyState, Pagination, Select, Skeleton, buttonVariants } from "@car-rentals/ui";
import type { CarsState } from "../hooks/use-cars";
import { CarCards } from "./car-cards";
import { CarFiltersDrawer, CarFiltersView } from "./car-filters-view";

const COLUMNS = "grid items-start gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]";

export function CarListView({ listRef, when, hasCars, cars, total, page, pageCount, pageSize, sort, getPageHref, ...filters }: Omit<CarsState, "status">) {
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
    <div className={COLUMNS}>
      <div role="group" aria-label="Filters" className="max-lg:hidden">
        <CarFiltersView {...filters} idPrefix="column" />
      </div>
      <section ref={listRef} aria-labelledby="cars" className="flex min-w-0 scroll-mt-8 flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-1">
            <h2 id="cars" className="text-h3">
              {when ? "Free cars" : "All cars"}
            </h2>
            {total > 0 && (
              <p role="status" className="text-small text-muted-foreground">
                {when ? `${total} free: ${when}` : `${total} cars. Choose a pick-up and return time to see which are free.`}
              </p>
            )}
          </div>
          <div className="flex items-end gap-3 max-sm:w-full">
            <CarFiltersDrawer {...filters} total={total} />
            <Select
              label="Sort by"
              options={sort.options}
              value={sort.value}
              onChange={(event) => sort.onChange(event.target.value)}
              className="max-sm:flex-1 sm:w-56"
            />
          </div>
        </div>
        {total > 0 ? (
          <CarCards cars={cars} />
        ) : (
          <EmptyState
            role="status"
            title="No car matches your filters"
            description="Remove a filter to see more cars."
            action={
              <Link href={filters.noFiltersHref} className={buttonVariants()}>
                Show all cars
              </Link>
            }
          />
        )}
        {pageCount > 1 && (
          <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />
        )}
      </section>
    </div>
  );
}

export function CarListSkeleton() {
  return (
    <div className={COLUMNS}>
      <div className="flex flex-col gap-3 max-lg:hidden">
        {["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => (
          <Skeleton key={id} className="h-5 w-32" />
        ))}
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-16" />
        <div className="auto-grid">
          {["a", "b", "c", "d", "e", "f"].map((id) => (
            <Card key={id} className="gap-3 [--card-p:1rem]">
              <CardMedia>
                <Skeleton className="aspect-video h-auto rounded-none" />
              </CardMedia>
              <Skeleton className="h-6 w-32" />
              <Skeleton />
              <Skeleton className="w-40" />
              <Skeleton className="h-8" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
