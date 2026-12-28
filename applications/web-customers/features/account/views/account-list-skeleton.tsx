import { Skeleton } from "@car-rentals/ui";

/** Loading placeholder for payments, messages and problems. */
export function AccountListSkeleton() {
  return (
    <div role="status" className="max-w-3xl divide-y divide-border border-y border-border">
      <span className="sr-only">Loading…</span>
      {["a", "b", "c", "d", "e"].map((id) => (
        <div key={id} className="flex flex-col gap-2 py-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="w-2/3" />
          <Skeleton className="w-1/3" />
        </div>
      ))}
    </div>
  );
}
