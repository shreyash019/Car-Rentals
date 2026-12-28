import type { AdminLink, AuditEntryView } from "@car-rentals/core";
import { toSearchHref } from "@car-rentals/web-kit/links";

/** Where centre staff work. Every other page is for admins. */
export const DESK_PATH = "/centre-desk";
export const isDeskPath = (path: string) => path === DESK_PATH || path.startsWith(`${DESK_PATH}/`);

/** Says who does what. Everyone may read it. */
export const ROLES_PATH = "/roles";

type About = AdminLink["about"] | AuditEntryView["about"];

/** The page about something. Drivers have no page of their own, so theirs is the check. */
export function toHref(about: About): string {
  switch (about.type) {
    case "PARTNER":
      return `/partners/accounts/${about.id}`;
    case "DRIVER":
      return `/partners/verify/${about.id}`;
    case "VEHICLE":
      return `/vehicles/${about.id}`;
    case "CUSTOMER":
      return `/customers/${about.id}`;
    case "BOOKING":
      return `/bookings/${about.id}`;
    case "CENTRE":
      return `/centres/${about.id}`;
    case "PROBLEM":
      return `/support/${about.id}`;
    case "RATES":
      return "/pricing";
    case "OFFER":
      return "/offers";
    case "CARS":
      return toSearchHref("/vehicles", { q: about.search });
    case "DRIVERS":
      return toSearchHref("/drivers", { q: about.search });
    case "BOOKINGS":
      return toSearchHref("/bookings", { tab: "past", q: about.search });
  }
}
