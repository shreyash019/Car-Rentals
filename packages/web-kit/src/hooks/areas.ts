import type { SessionUserView } from "@car-rentals/core";
import { withNext } from "./safe-next";

type Role = SessionUserView["role"];

/** Where each role starts. Addresses of the whole site, so they work from every app. */
const START_PAGES: Record<Role, { href: string; label: string }> = {
  CUSTOMER: { href: "/", label: "Go to the home page" },
  PARTNER: { href: "/providers/dashboard", label: "Go to your dashboard" },
  DRIVER: { href: "/providers/driver", label: "Go to your driver pages" },
  ADMIN: { href: "/admin", label: "Go to the overview" },
  CENTRE_STAFF: { href: "/admin/centre-desk", label: "Go to the centre desk" },
};
export const toStartPage = (role: Role) => START_PAGES[role];

/** The first match counts, so the smaller area comes first. */
const AREAS: [path: string, role: Role][] = [
  ["/admin/centre-desk", "CENTRE_STAFF"],
  ["/admin", "ADMIN"],
  ["/providers/driver", "DRIVER"],
  ["/providers", "PARTNER"],
];

/** Whose page this is, e.g. "/providers/driver/trips" → DRIVER. Only to guide people: the backend checks who may see what. */
export function toPageRole(href: string): Role {
  const [path = ""] = href.split(/[?#]/);
  return AREAS.find(([area]) => path === area || path.startsWith(`${area}/`))?.[1] ?? "CUSTOMER";
}

/** The page someone asked for, or their own start page if it belongs to another role. */
export const toPageAfterLogin = (role: Role, next: string) => (next !== "/" && toPageRole(next) === role ? next : START_PAGES[role].href);

/** The login with the title and links for one role. Everyone uses the same form. */
export const toLoginDoor = (role: Role) => withNext("/login", START_PAGES[role].href);

/** Link to the one login of the site. `path`: the page to come back to, without the basePath of the app. */
export const toLoginHref = (app: "providers" | "admin", path: string) => withNext("/login", path === "/" ? `/${app}` : `/${app}${path}`);
