"use client";

import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { AppHeader } from "./app-shell";
import { BottomNav } from "./bottom-nav";
import { Drawer } from "./dialog";
import { MenuIcon } from "./icons";
import { SideNav, type NavSection } from "./side-nav";
import { TriggerButton } from "./trigger-button";

export type ConsoleLayoutProps = {
  sections: NavSection[];
  /** Path of the open page, without the app's basePath. */
  currentHref: string;
  /** Default <Logo />. */
  brand?: ReactNode;
  /** Next to the brand, e.g. <Badge>Admin</Badge>. */
  badge?: ReactNode;
  /** Right side of the header. Default <ThemeToggle />. */
  actions?: ReactNode;
  /** Small screens: a menu button (default), or a bar at the bottom for up to 5 pages. */
  smallScreenNav?: "menu" | "bottom";
  children: ReactNode;
  className?: string;
  classNames?: Partial<Record<"root" | "sidebar" | "main", string>>;
};

/** Page frame for the partner and admin apps: sidebar on large screens, a menu drawer or a bottom bar on small ones. */
export function ConsoleLayout({ sections, currentHref, brand, badge, actions, smallScreenNav = "menu", children, className, classNames = {} }: ConsoleLayoutProps) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col", className, classNames.root)}>
      <AppHeader sticky brand={brand} badge={badge} actions={actions} />
      <div className="page-container flex flex-1 flex-col gap-gutter py-6 lg:flex-row">
        {smallScreenNav === "menu" && (
          <div className="lg:hidden">
            <Drawer
              side="left"
              title="Menu"
              trigger={
                <TriggerButton variant="outline">
                  <MenuIcon /> Menu
                </TriggerButton>
              }
            >
              {({ close }) => <SideNav sections={sections} currentHref={currentHref} onNavigate={close} />}
            </Drawer>
          </div>
        )}
        <aside className={cn("hidden w-60 shrink-0 lg:block", classNames.sidebar)}>
          <div className="sticky top-22 max-h-[calc(100dvh-6rem)] overflow-y-auto">
            <SideNav sections={sections} currentHref={currentHref} />
          </div>
        </aside>
        <main className={cn("min-w-0 flex-1", classNames.main)}>{children}</main>
      </div>
      {smallScreenNav === "bottom" && sections.length > 0 && (
        <BottomNav items={sections.flatMap((s) => s.items)} currentHref={currentHref} className="lg:hidden" />
      )}
    </div>
  );
}
