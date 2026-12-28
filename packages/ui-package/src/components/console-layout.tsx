"use client";

import type { ReactNode } from "react";
import { AREA_CLASS, type Area } from "../lib/area";
import { cn } from "../lib/cn";
import { AppHeader } from "./app-shell";
import { BottomNav } from "./bottom-nav";
import { Drawer } from "./dialog";
import { MenuIcon } from "./icons";
import { SideNav, type NavSection } from "./side-nav";
import { TriggerButton } from "./trigger-button";

export type ConsoleLayoutProps = {
  /** Without any, there is no menu, e.g. for someone who isn't logged in. */
  sections: NavSection[];
  /** Path of the open page, without the app's basePath. */
  currentHref: string;
  /** Whose pages these are. Sets the color of the header, the badge and the open menu item. */
  area?: Area;
  /** Default <Logo />. */
  brand?: ReactNode;
  /** Next to the brand, e.g. <Badge>Admin</Badge>. */
  badge?: ReactNode;
  /** Right side of the header. Default <ThemeToggle />. */
  actions?: ReactNode;
  /** Small screens: a menu button (default), or a bar at the bottom for up to 5 pages. */
  smallScreenNav?: "menu" | "bottom";
  /** Under every page, e.g. <AppFooter />. Not shown together with the bar at the bottom. */
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  classNames?: Partial<Record<"root" | "sidebar" | "main", string>>;
};

/** Page frame for the partner and admin apps: sidebar on large screens, a menu drawer or a bottom bar on small ones. */
export function ConsoleLayout({ sections, currentHref, area, brand, badge, actions, smallScreenNav = "menu", footer, children, className, classNames = {} }: ConsoleLayoutProps) {
  const hasMenu = sections.length > 0;
  const hasBottomNav = smallScreenNav === "bottom" && hasMenu;
  const areaClass = area && AREA_CLASS[area];
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col", areaClass, className, classNames.root)}>
      <AppHeader sticky variant={area ? "bar" : "plain"} area={area} brand={brand} badge={badge} actions={actions} />
      <div className="page-container flex flex-1 flex-col gap-gutter py-6 lg:flex-row">
        {smallScreenNav === "menu" && hasMenu && (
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
              {/* The drawer opens outside this frame, so it needs the color again. */}
              {({ close }) => <SideNav sections={sections} currentHref={currentHref} onNavigate={close} className={areaClass} />}
            </Drawer>
          </div>
        )}
        {hasMenu && (
          <aside className={cn("hidden w-60 shrink-0 lg:block", classNames.sidebar)}>
            <div className="sticky top-22 max-h-[calc(100dvh-6rem)] overflow-y-auto">
              <SideNav sections={sections} currentHref={currentHref} />
            </div>
          </aside>
        )}
        <main className={cn("min-w-0 flex-1", classNames.main)}>{children}</main>
      </div>
      {footer && <div className={cn(hasBottomNav && "hidden lg:block")}>{footer}</div>}
      {hasBottomNav && (
        <BottomNav items={sections.flatMap((s) => s.items)} currentHref={currentHref} className="lg:hidden" />
      )}
    </div>
  );
}
