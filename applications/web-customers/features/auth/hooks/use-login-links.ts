"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { withNext } from "@car-rentals/web-kit";

const ACCOUNT_PAGES = ["/login", "/register", "/verify", "/forgot-password"];

/** This page, with its search. */
function useHere(): string {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return ACCOUNT_PAGES.includes(pathname) ? "/" : `${pathname}${search && `?${search}`}`;
}

/** Link to a page that can bring people back here. */
export const useReturnHref = (path: string) => withNext(path, useHere());

/** Links to log in or sign up, and then come back to this page. */
export function useLoginLinks() {
  const here = useHere();
  return { loginHref: withNext("/login", here), registerHref: withNext("/register", here) };
}
