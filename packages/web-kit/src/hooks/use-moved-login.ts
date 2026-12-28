import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toLoginHref } from "./areas";
import { safeNext } from "./safe-next";
import { site } from "./site";

const FIRST_PAGE = { providers: "/dashboard", admin: "/" } as const;

/** The partner and admin apps once had their own login. Old links to it lead to the one login, with the same page to come back to. */
export function useMovedLogin(app: "providers" | "admin"): string {
  const next = safeNext(useSearchParams().get("next"));
  const href = toLoginHref(app, next === "/" ? FIRST_PAGE[app] : next);
  useEffect(() => site.replace(href), [href]);
  return href;
}
