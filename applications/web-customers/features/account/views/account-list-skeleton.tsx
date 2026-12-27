import { Card, Skeleton } from "@car-rentals/ui";

/** Loading placeholder for payments and messages. */
export function AccountListSkeleton() {
  return (
    <div role="status" className="flex max-w-3xl flex-col gap-4">
      <span className="sr-only">Loading…</span>
      {["a", "b", "c", "d"].map((id) => (
        <Card key={id} className="gap-3">
          <Skeleton className="h-7 w-48" />
          <Skeleton />
          <Skeleton className="w-1/2" />
        </Card>
      ))}
    </div>
  );
}
