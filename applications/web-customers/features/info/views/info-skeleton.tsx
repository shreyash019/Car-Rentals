import { Skeleton } from "@car-rentals/ui";

export function InfoSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-gutter">
      <span className="sr-only">Loading…</span>
      {["a", "b", "c"].map((id) => (
        <Skeleton key={id} className="h-56 max-w-3xl rounded-card" />
      ))}
    </div>
  );
}
