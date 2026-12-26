"use client";

import type { ReactNode } from "react";
import { Link } from "react-aria-components";
import { cn } from "../lib/cn";

export type NavSection = {
  /** Leave it out for a single list without groups. */
  title?: string;
  items: { href: string; label: ReactNode; icon?: ReactNode }[];
};

export type SideNavProps = {
  sections: NavSection[];
  /** Path of the open page, without the app's basePath. From usePathname(). */
  currentHref: string;
  /** Called when a link is chosen, e.g. to close a drawer. */
  onNavigate?: () => void;
  /** Read by screen readers. Default "Main menu". */
  label?: string;
  className?: string;
  classNames?: Partial<Record<"root" | "section" | "title" | "link", string>>;
};

const contains = (href: string, path: string) => path === href || path.startsWith(href === "/" ? "/" : `${href}/`);

/** The most exact match, so /partners/verify doesn't also mark /partners. */
function findActive(sections: NavSection[], path: string) {
  return sections
    .flatMap((s) => s.items.map((i) => i.href))
    .filter((href) => contains(href, path))
    .sort((a, b) => b.length - a.length)[0];
}

/** Sidebar links for the partner and admin apps. Needs <UIProvider navigate> for page changes without a reload. */
export function SideNav({ sections, currentHref, onNavigate, label = "Main menu", className, classNames = {} }: SideNavProps) {
  const activeHref = findActive(sections, currentHref);

  return (
    <nav aria-label={label} className={cn("flex flex-col gap-6", className, classNames.root)}>
      {sections.map((section, i) => (
        <div key={section.title ?? i} className={cn("flex flex-col gap-1", classNames.section)}>
          {section.title && (
            <p className={cn("px-3 text-caption font-medium text-muted-foreground", classNames.title)}>{section.title}</p>
          )}
          <ul className="grid gap-0.5">
            {section.items.map((item) => {
              const active = item.href === activeHref;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onPress={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-3 rounded-control px-3 py-2 text-small transition-colors data-focus-visible:focus-halo",
                      active ? "tone-primary-subtle font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      classNames.link,
                    )}
                  >
                    {item.icon}
                    <span className="min-w-0">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
