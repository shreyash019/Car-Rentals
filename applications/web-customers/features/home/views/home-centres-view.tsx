import Link from "next/link";
import { Card, EmptyState, MapPinIcon, Skeleton, buttonVariants } from "@car-rentals/ui";
import type { HomeCentresData } from "../hooks/use-home-centres";

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-4";

export function HomeCentresView({ centres, allLabel }: HomeCentresData) {
  if (centres.length === 0) return <EmptyState title="There are no centres yet" description="You can still take a cab, or a car with a driver." />;
  return (
    <div className="flex flex-col items-start gap-6">
      <ul className={`${GRID} w-full`}>
        {centres.map(({ id, name, address, hours, cars, href }) => (
          <Card key={id} as="li" interactive className="gap-1 [--card-p:1.25rem]">
            <span aria-hidden="true" className="tone-strong-subtle mb-2 grid size-10 place-items-center rounded-full">
              <MapPinIcon className="size-5" />
            </span>
            <h3 className="text-h4">
              <Link href={href} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h3>
            <p className="text-small">{address}</p>
            <p className="mt-auto pt-2 text-small text-muted-foreground">{hours}</p>
            <p className="text-small text-muted-foreground">{cars}</p>
          </Card>
        ))}
      </ul>
      <Link href="/centres" className={buttonVariants({ variant: "outline" })}>
        {allLabel}
      </Link>
    </div>
  );
}

export function HomeCentresSkeleton() {
  return (
    <div role="status" className="flex flex-col items-start gap-6">
      <span className="sr-only">Loading…</span>
      <div className={`${GRID} w-full`}>
        {["a", "b", "c", "d"].map((id) => (
          <Skeleton key={id} className="h-52 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-10 w-44" />
    </div>
  );
}
