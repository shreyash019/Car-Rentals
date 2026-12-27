import { usePathname } from "next/navigation";
import { withNext } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";
import { DESK_PATH, isDeskPath } from "@/lib/links";
import { DESK_SECTIONS, NAV_SECTIONS } from "./nav-sections";

/** What the frame shows for each kind of user. */
const AREAS = {
  ADMIN: { sections: NAV_SECTIONS, badge: "Admin", home: { href: "/", label: "Overview" } },
  CENTRE_STAFF: { sections: DESK_SECTIONS, badge: "Centre", home: { href: DESK_PATH, label: "Centre desk" } },
};

/** Frame of every page, and who may see it. The backend checks this again. */
export function useConsole() {
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const { onLogout, isLoggingOut } = useLogout();

  function toGate() {
    if (isLoading) return { status: "LOADING" } as const;
    if (!user) return { status: "LOGIN_NEEDED", loginHref: withNext("/login", pathname) } as const;
    if (user.role !== "ADMIN" && user.role !== "CENTRE_STAFF") return { status: "WRONG_ACCOUNT", name: user.name, roleLabel: user.roleLabel } as const;
    if (areaRole === user.role) return { status: "OPEN" } as const;
    return { status: "OTHER_PAGES", pagesFor: areaRole === "ADMIN" ? "admins" : "centre staff", home: AREAS[user.role].home } as const;
  }
  const areaRole = isDeskPath(pathname) ? "CENTRE_STAFF" : "ADMIN";
  const gate = toGate();
  const { sections, badge, home } = AREAS[user?.role === "ADMIN" || user?.role === "CENTRE_STAFF" ? user.role : areaRole];
  const hasMenu = gate.status !== "LOGIN_NEEDED" && gate.status !== "WRONG_ACCOUNT";
  return { gate, isLoggingOut, frame: { sections: hasMenu ? sections : [], badge, home, currentHref: pathname, user, onLogout } };
}
export type ConsoleFrame = ReturnType<typeof useConsole>["frame"];

/** Before anything is known. Most visitors are admins. */
export const FIRST_FRAME: ConsoleFrame = { ...AREAS.ADMIN, currentHref: "", user: null, onLogout() {} };
