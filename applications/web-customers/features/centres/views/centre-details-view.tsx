import type { ReactNode } from "react";
import Link from "next/link";
import type { CentreView } from "@car-rentals/core";
import { Breadcrumbs, Card, EmptyState, Skeleton, buttonVariants } from "@car-rentals/ui";

type CentreDetailsViewProps = {
  centre: CentreView;
  searchHref: string;
  /** Empty when the centre has no cars. */
  cars: ReactNode;
};

export function CentreDetailsView({ centre, searchHref, cars }: CentreDetailsViewProps) {
  const { name, address, hours, phone } = centre;
  return (
    <>
      <Breadcrumbs linkComponent={Link} items={[{ label: "Centres", href: "/centres" }, { label: name }]} />
      <h1>{name}</h1>
      <Card className="max-w-2xl">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Address</dt>
            <dd>{address}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Opening hours</dt>
            <dd>{hours}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Phone</dt>
            <dd>
              <a href={`tel:${phone}`} className="link">
                {phone}
              </a>
            </dd>
          </div>
        </dl>
        <Link href={searchHref} className={buttonVariants({ className: "self-start" })}>
          Find a free car here
        </Link>
      </Card>
      <section aria-labelledby="centre-cars" className="flex flex-col gap-4">
        <h2 id="centre-cars">Cars at this centre</h2>
        {cars || <EmptyState title="There are no cars here yet" description="Look at our other centres to find one." />}
      </section>
    </>
  );
}

export function CentreDetailsSkeleton() {
  return (
    <div role="status" className="stack">
      <span className="sr-only">Loading…</span>
      <Skeleton className="w-40" />
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-48 max-w-2xl rounded-card" />
      <div className="auto-grid">
        {["a", "b", "c"].map((id) => (
          <Skeleton key={id} className="h-40 rounded-card" />
        ))}
      </div>
    </div>
  );
}
