import { Skeleton } from "@car-rentals/ui";

/** Loading placeholder for a form or a text without a box. */
export function SectionSkeleton() {
  return (
    <div role="status" className="flex max-w-2xl flex-col gap-4">
      <span className="sr-only">Loading…</span>
      <Skeleton className="w-24" />
      <Skeleton className="h-10" />
      <Skeleton className="w-24" />
      <Skeleton className="h-10" />
      <Skeleton className="w-2/3" />
      <Skeleton className="h-10 w-40" />
    </div>
  );
}
