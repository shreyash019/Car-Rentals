import { ArrowRightIcon } from "@car-rentals/ui";

/** Pickup and drop in one line. */
export function RouteTextView({ pickup, drop }: { pickup: string; drop: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="truncate">{pickup}</span>
      <ArrowRightIcon label="to" className="shrink-0 text-muted-foreground" />
      <span className="truncate">{drop}</span>
    </span>
  );
}
