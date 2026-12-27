import { usePathname } from "next/navigation";
import { withNext } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";
import { NAV_SECTIONS } from "./nav-sections";

/** Frame of every admin page, and who may see it. The backend checks this again. */
export function useConsole() {
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const { onLogout, isLoggingOut } = useLogout();

  function toGate() {
    if (isLoading) return { status: "LOADING" } as const;
    if (!user) return { status: "LOGIN_NEEDED", loginHref: withNext("/login", pathname) } as const;
    if (user.role === "ADMIN") return { status: "OPEN" } as const;
    return { status: user.role === "CENTRE_STAFF" ? "CENTRE_STAFF" : "WRONG_ACCOUNT", name: user.name, roleLabel: user.roleLabel } as const;
  }
  const gate = toGate();
  const isOpen = gate.status === "OPEN" || gate.status === "LOADING";
  return { gate, isLoggingOut, frame: { sections: isOpen ? NAV_SECTIONS : [], currentHref: pathname, user, onLogout } };
}
export type ConsoleFrame = ReturnType<typeof useConsole>["frame"];
