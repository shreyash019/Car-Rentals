import Link from "next/link";
import type { CentresView } from "@car-rentals/core";
import { Card, EmptyState, MapView, Skeleton, cn } from "@car-rentals/ui";

/** Taller on phones, so the pins don't cover each other. The skeleton has the same shape. */
const MAP_SHAPE = "aspect-square sm:aspect-video";

type CentreListViewProps = CentresView & { mapStyleUrl?: string };

export function CentreListView({ centres, markers, mapStyleUrl }: CentreListViewProps) {
  if (centres.length === 0) return <EmptyState title="There are no centres yet" description="Please come back later." />;
  return (
    <>
      <MapView label="Our centres" markers={markers} styleUrl={mapStyleUrl} className="max-w-4xl" classNames={{ map: MAP_SHAPE }} />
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
      <Skeleton className={cn(MAP_SHAPE, "h-auto max-w-4xl rounded-card")} />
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
