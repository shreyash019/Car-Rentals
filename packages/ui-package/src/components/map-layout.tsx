import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type MapLayoutProps = {
  /** Fills its box, e.g. `<MapView isFullSize />`. */
  map: ReactNode;
  /** The panel: heading, form, choices or details. */
  children: ReactNode;
  /** Main button of the page. It stays at the bottom of the screen. */
  action?: ReactNode;
  className?: string;
  classNames?: Partial<Record<"root" | "panel" | "content" | "action" | "map", string>>;
};

/** Keeps a focused control above the button bar when the browser scrolls to it. A radio is at the top of its tile, so it needs more room. */
const ABOVE_ACTION = "[&_:is(a,button,summary)]:scroll-mb-28 [&_input]:scroll-mb-44";

/**
 * A page around one map. Large screens: panel on the left, and a map that stays while the panel scrolls.
 * Phones: map on top, panel below. The panel comes first in the page, so screen readers get to it before the map.
 */
export function MapLayout({ map, children, action, className, classNames = {} }: MapLayoutProps) {
  return (
    <div className={cn("flex flex-col lg:grid lg:grid-cols-[420px_minmax(0,1fr)]", className, classNames.root)}>
      {/* 4rem is the height of AppHeader. */}
      <div className={cn("flex min-w-0 flex-col lg:min-h-[calc(100dvh-4rem)] lg:border-e lg:border-border", classNames.panel)}>
        <div className={cn("flex flex-1 flex-col gap-6 px-gutter py-6", action && ABOVE_ACTION, classNames.content)}>{children}</div>
        {action && <div className={cn("sticky bottom-0 z-10 border-t border-border bg-background px-gutter py-4", classNames.action)}>{action}</div>}
      </div>
      <div className={cn("h-[28dvh] min-h-48 max-lg:order-first lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)]", classNames.map)}>{map}</div>
    </div>
  );
}
