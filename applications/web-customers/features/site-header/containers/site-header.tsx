"use client";

import { NAV } from "../hooks/nav-items";
import { useSiteHeader } from "../hooks/use-site-header";
import { SiteHeaderView } from "../views/site-header-view";

export function SiteHeader() {
  return <SiteHeaderView {...useSiteHeader()} />;
}

/** The same header before the address and the user are known. */
export function SiteHeaderFallback() {
  return <SiteHeaderView nav={NAV} currentHref="" user={null} isLoading loginHref="/login" accountItems={[]} onLogout={() => {}} />;
}
