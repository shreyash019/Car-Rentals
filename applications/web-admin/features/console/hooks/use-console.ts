import { usePathname } from "next/navigation";
import { site, toLoginHref } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";
import { DESK_PATH, ROLES_PATH, isDeskPath } from "@/lib/links";
import { DESK_SECTIONS, NAV_SECTIONS } from "./nav-sections";

/** What the frame shows for each kind of user. */
const AREAS = {
  ADMIN: { sections: NAV_SECTIONS, area: "admin", badge: "Admin", home: { href: "/", label: "Overview" } },
  CENTRE_STAFF: { sections: DESK_SECTIONS, area: "centre", badge: "Centre", home: { href: DESK_PATH, label: "Centre desk" } },
} as const;

/** Frame of every page, and who may see it. The backend checks this again. */
export function useConsole() {
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const { onLogout } = useLogout();
  const areaRole = isDeskPath(pathname) ? "CENTRE_STAFF" : "ADMIN";

  function toGate() {
    if (pathname === ROLES_PATH) return { status: "OPEN" } as const;
    if (isLoading) return { status: "LOADING" } as const;
    if (!user) return { status: "LOGIN_NEEDED", loginHref: toLoginHref("admin", pathname) } as const;
    if (user.role === areaRole) return { status: "OPEN" } as const;
    return { status: "WRONG_ACCOUNT", pagesFor: areaRole === "ADMIN" ? "admins" : "centre staff" } as const;
  }
  const ownRole = user?.role === "ADMIN" || user?.role === "CENTRE_STAFF" ? user.role : undefined;
  const { sections, area, badge, home } = AREAS[ownRole ?? areaRole];
  const accountItems = [{ label: "Customer site", onAction: () => site.open("/") }];
  const hasMenu = isLoading || ownRole !== undefined;
  return { gate: toGate(), frame: { sections: hasMenu ? sections : [], area, badge, home, currentHref: pathname, user, accountItems, onLogout } };
}
export type ConsoleFrame = ReturnType<typeof useConsole>["frame"];

/** Before anything is known. Most visitors are admins. */
export const FIRST_FRAME: ConsoleFrame = { ...AREAS.ADMIN, currentHref: "", user: null, accountItems: [], onLogout() {} };
