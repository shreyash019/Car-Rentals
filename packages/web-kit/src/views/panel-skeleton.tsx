import { Card, Skeleton } from "@car-rentals/ui";

/** Loading placeholder for pages with one or two panels. */
export function PanelSkeleton({ panels = 1 }: { panels?: 1 | 2 }) {
  return (
    <div role="status" className={panels === 2 ? "grid gap-gutter lg:grid-cols-2" : "max-w-2xl"}>
      <span className="sr-only">Loading…</span>
      <Card>
        <Skeleton className="h-8 w-48" />
        <Skeleton />
        <Skeleton />
        <Skeleton className="w-2/3" />
        <Skeleton className="h-10" />
      </Card>
      {panels === 2 && <Skeleton className="aspect-video h-auto rounded-card" />}
    </div>
  );
}
