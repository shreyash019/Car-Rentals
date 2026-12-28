import type { ReactNode } from "react";
import { Card, MapLayout, Skeleton } from "@car-rentals/ui";

/** A `MapLayout` page that is still loading. `children` = placeholder for the panel, if it differs from the usual one. */
export function MapPageSkeleton({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <MapLayout map={<Skeleton className="h-full rounded-none" />}>
      <h1 className="text-h2">{title}</h1>
      {children ?? <PanelContentSkeleton />}
    </MapLayout>
  );
}

export function PanelContentSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-8 w-48" />
      <Skeleton />
      <Skeleton className="w-2/3" />
      <Card variant="filled">
        <Skeleton className="w-24" />
        <Skeleton className="h-8" />
      </Card>
      <Skeleton />
      <Skeleton className="w-1/2" />
    </div>
  );
}

/** Instead of a `MapLayout` page, when there is nothing to show on a map. */
export function MessagePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page-container flex flex-col gap-6 py-6 lg:py-8">
      <h1 className="text-h2">{title}</h1>
      {children}
    </div>
  );
}
