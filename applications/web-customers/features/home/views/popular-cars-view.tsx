import Link from "next/link";
import { Card, CardMedia, CarIllustration, EmptyState, Price, SeatIcon, Skeleton, buttonVariants } from "@car-rentals/ui";
import type { PopularCar } from "../hooks/use-popular-cars";

const GRID = "grid grid-cols-2 gap-gutter lg:grid-cols-4";
const MEDIA = "bg-sky px-3 pt-6 pb-3 sm:px-5 sm:pt-8 sm:pb-4";

export function PopularCarsView({ cars }: { cars: PopularCar[] }) {
  if (cars.length === 0) {
    return (
      <EmptyState
        title="No cars to show right now"
        description="Cars come and go during the day. You can still take a cab."
        action={
          <Link href="/cab" className={buttonVariants()}>
            Find a cab
          </Link>
        }
      />
    );
  }
  return (
    <ul className={GRID}>
      {cars.map(({ id, name, type, typeLabel, seats, dailyRate, href }) => (
        <Card key={id} as="li" interactive className="fx-car-roll [--card-p:1rem]">
          <CardMedia className={MEDIA}>
            <CarIllustration type={type} />
          </CardMedia>
          <div className="flex flex-col gap-1">
            <h3 className="text-h4">
              <Link href={href} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h3>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted-foreground">
              {typeLabel}
              <span className="inline-flex items-center gap-1">
                <SeatIcon /> {seats} seats
              </span>
            </p>
          </div>
          <Price amount={dailyRate} period="/day" className="mt-auto" />
        </Card>
      ))}
    </ul>
  );
}

export function PopularCarsSkeleton() {
  return (
    <div role="status" className={GRID}>
      <span className="sr-only">Loading…</span>
      {["a", "b", "c", "d"].map((id) => (
        <Card key={id} className="[--card-p:1rem]">
          <CardMedia className={MEDIA}>
            <div className="aspect-[300/106]" />
          </CardMedia>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="w-24" />
          <Skeleton className="h-7 w-28" />
        </Card>
      ))}
    </div>
  );
}
