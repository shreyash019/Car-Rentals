import type { CarsView } from "@car-rentals/core";
import { Card, EmptyState, Price, Rating, Skeleton } from "@car-rentals/ui";

export function CarListView({ when, cars }: CarsView) {
  if (cars.length === 0) {
    return (
      <EmptyState
        role="status"
        title="No free cars for these times"
        description="Try other times, or choose “Any centre” to see cars from every centre."
      />
    );
  }
  return (
    <section aria-labelledby="cars" className="flex flex-col gap-4">
      <h2 id="cars">{when ? "Free cars" : "All cars"}</h2>
      <p role="status" className="text-muted-foreground">
        {when ? `${cars.length} free: ${when}` : "Choose a pick-up and return time to see which cars are free."}
      </p>
      <ul className="auto-grid">
        {cars.map(({ id, name, details, centre, rating, dailyRate }) => (
          <Card key={id} as="li">
            <div className="flex flex-col gap-1">
              <h3>{name}</h3>
              <p className="text-small text-muted-foreground">{details}</p>
              <p className="text-small text-muted-foreground">{centre}</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <Price amount={dailyRate} period="/day" />
              <Rating value={rating} size="sm" />
            </div>
          </Card>
        ))}
      </ul>
    </section>
  );
}

export function CarListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-5 w-64" />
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
