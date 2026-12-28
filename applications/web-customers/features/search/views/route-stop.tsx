import type { ReactNode } from "react";
import { cn } from "@car-rentals/ui";

const DOT = "absolute start-0 top-10 size-3.5 rounded-full border-[3px] border-primary";
const LINE = "absolute start-1.5 w-0.5 bg-border";

/** A field with a dot next to it. A line joins the pickup dot to the drop dot below. */
export function RouteStop({ kind, children }: { kind: "pickup" | "drop"; children: ReactNode }) {
  const isPickup = kind === "pickup";
  return (
    <div className="relative ps-7">
      {/* The pickup line also crosses the gap between the two fields. */}
      <span aria-hidden="true" className={cn(LINE, isPickup ? "top-13.5 -bottom-4" : "top-0 h-10")} />
      <span aria-hidden="true" className={cn(DOT, !isPickup && "bg-primary")} />
      {children}
    </div>
  );
}
