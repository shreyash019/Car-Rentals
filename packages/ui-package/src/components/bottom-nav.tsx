"use client";

import type { ReactNode } from "react";
import { Link } from "react-aria-components";
import { findActiveHref } from "../lib/active-href";
import { cn } from "../lib/cn";

export type BottomNavProps = {
  /** Up to 5, with short labels. */
  items: { href: string; label: ReactNode }[];
  /** Path of the open page, without the app's basePath. From usePathname(). */
  currentHref: string;
  /** Read by screen readers. Default "Main menu". */
  label?: string;
  className?: string;
};

/** Main pages at the bottom of a phone, one tap away. Stays in view while the page scrolls. Needs <UIProvider navigate>. */
export function BottomNav({ items, currentHref, label = "Main menu", className }: BottomNavProps) {
  const activeHref = findActiveHref(items.map((i) => i.href), currentHref);
  return (
    <nav
      aria-label={label}
      data-bottom-nav=""
      className={cn("sticky bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] text-surface-foreground print:hidden", className)}
    >
      <ul className="flex">
        {items.map((item) => {
          const active = item.href === activeHref;
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 items-center justify-center border-t-2 px-1 text-center text-small transition-colors outline-none data-focus-visible:focus-halo",
                  active ? "tone-area-subtle border-[var(--area,var(--link))] font-semibold" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
