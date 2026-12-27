"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { withNext } from "./safe-next";

const ACCOUNT_PAGES = ["/login", "/register", "/verify", "/forgot-password"];

/** Links to log in or sign up, and then come back to this page. */
export function useLoginLinks() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = ACCOUNT_PAGES.includes(pathname) ? "/" : `${pathname}${search && `?${search}`}`;
  return { loginHref: withNext("/login", here), registerHref: withNext("/register", here) };
}
