import { Card, Skeleton } from "@car-rentals/ui";

/** Loading placeholder for pages with a list. */
export function ListSkeleton() {
  return (
    <div role="status" className="flex max-w-3xl flex-col gap-4">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-10 w-40" />
      {["a", "b", "c"].map((id) => (
        <Card key={id} className="gap-3">
          <Skeleton className="h-7 w-40" />
          <Skeleton />
          <Skeleton className="w-2/3" />
        </Card>
      ))}
    </div>
  );
}
