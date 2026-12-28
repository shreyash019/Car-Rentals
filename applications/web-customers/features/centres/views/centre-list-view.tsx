import Link from "next/link";
import type { CentresView } from "@car-rentals/core";
import { Card, EmptyState, MapView, Skeleton, cn, type MapViewProps } from "@car-rentals/ui";

/** Taller on phones, so the pins don't cover each other. The skeleton has the same shape. */
const MAP_SHAPE = "aspect-square sm:aspect-video lg:aspect-auto lg:h-[calc(100dvh-14rem)] lg:min-h-96";
/** Large screens: the map stays visible next to the list. */
const PAGE = "flex flex-col gap-6 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-8";
const MAP = "lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1";
const LIST = "flex flex-col gap-3 sm:max-lg:grid sm:max-lg:grid-cols-2";

type CentreListViewProps = CentresView & { mapStyle: Pick<MapViewProps, "styleUrl" | "darkStyleUrl"> };

export function CentreListView({ centres, markers, mapStyle }: CentreListViewProps) {
  if (centres.length === 0) return <EmptyState title="There are no centres yet" description="Please come back later." />;
  return (
    <div className={PAGE}>
      <MapView {...mapStyle} label="Our centres" markers={markers} className={MAP} classNames={{ map: MAP_SHAPE }} />
      <ul className={LIST}>
        {centres.map(({ id, name, address, hours, cars }) => (
          <Card key={id} as="li" interactive className="gap-1 [--card-p:1rem]">
            <h2 className="text-body font-semibold">
              <Link href={`/centres/${id}`} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h2>
            <p className="text-small">{address}</p>
            <p className="text-small text-muted-foreground">{hours}</p>
            <p className="text-small text-muted-foreground">{cars}</p>
          </Card>
        ))}
      </ul>
    </div>
  );
}

export function CentreListSkeleton() {
  return (
    <div role="status" className={PAGE}>
      <span className="sr-only">Loading…</span>
      <Skeleton className={cn(MAP_SHAPE, "rounded-card max-lg:h-auto", MAP)} />
      <div className={LIST}>
        {["a", "b", "c", "d", "e", "f"].map((id) => (
          <Card key={id} className="gap-2 [--card-p:1rem]">
            <Skeleton className="h-6 w-40" />
            <Skeleton />
            <Skeleton className="w-32" />
          </Card>
        ))}
      </div>
    </div>
  );
}
