import Link from "next/link";
import type { CentresView } from "@car-rentals/core";
import { Card, EmptyState, MapView, Skeleton } from "@car-rentals/ui";

export function CentreListView({ centres, markers }: CentresView) {
  if (centres.length === 0) return <EmptyState title="There are no centres yet" description="Please come back later." />;
  return (
    <>
      <MapView label="Our centres" markers={markers} className="max-w-4xl" />
      <ul className="auto-grid">
        {centres.map(({ id, name, address, hours, cars }) => (
          <Card key={id} as="li" interactive className="gap-2">
            <h2 className="text-h4">
              <Link href={`/centres/${id}`} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h2>
            <p>{address}</p>
            <p className="text-small text-muted-foreground">{hours}</p>
            <p className="text-small text-muted-foreground">{cars}</p>
          </Card>
        ))}
      </ul>
    </>
  );
}

export function CentreListSkeleton() {
  return (
    <div role="status" className="stack">
      <span className="sr-only">Loading…</span>
      <Skeleton className="aspect-video h-auto max-w-4xl rounded-card" />
      <div className="auto-grid">
        {["a", "b", "c", "d", "e", "f"].map((id) => (
          <Card key={id}>
            <Skeleton className="h-7 w-40" />
            <Skeleton />
            <Skeleton className="w-32" />
          </Card>
        ))}
      </div>
    </div>
  );
}
