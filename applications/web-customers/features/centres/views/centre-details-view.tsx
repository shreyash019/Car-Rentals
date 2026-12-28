import type { ReactNode } from "react";
import Link from "next/link";
import type { CentreView } from "@car-rentals/core";
import { Breadcrumbs, EmptyState, Skeleton, buttonVariants } from "@car-rentals/ui";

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2">{name}</h1>
        <Link href={searchHref} className={buttonVariants()}>
          Find a free car here
        </Link>
      </div>
      <dl className="grid gap-4 border-y border-border py-4 sm:grid-cols-3">
        <div>
          <dt className="text-small text-muted-foreground">Address</dt>
          <dd>{address}</dd>
        </div>
        <div>
          <dt className="text-small text-muted-foreground">Opening hours</dt>
          <dd>{hours}</dd>
        </div>
        <div>
          <dt className="text-small text-muted-foreground">Phone</dt>
          <dd>
            <a href={`tel:${phone}`} className="link">
              {phone}
            </a>
          </dd>
        </div>
      </dl>
      <section aria-labelledby="centre-cars" className="flex flex-col gap-4">
        <h2 id="centre-cars" className="text-h3">
          Cars at this centre
        </h2>
        {cars || <EmptyState title="There are no cars here yet" description="Look at our other centres to find one." />}
      </section>
    </>
  );
}

export function CentreDetailsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading…</span>
      <Skeleton className="w-40" />
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-20" />
      <div className="auto-grid">
        {["a", "b", "c"].map((id) => (
          <Skeleton key={id} className="h-80 rounded-card" />
        ))}
      </div>
    </div>
  );
}
