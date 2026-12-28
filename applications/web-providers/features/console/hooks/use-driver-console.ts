import { usePathname } from "next/navigation";
import { toLoginHref } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";
import { toAccountItems } from "./account-items";
import { DRIVER_SECTIONS, ROLES_PAGE } from "./nav-sections";
import type { ConsoleFrame } from "./use-console";

/** Frame of every driver page, and who may see it. The backend checks this again. */
export function useDriverConsole() {
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const { onLogout } = useLogout();

  function toGate() {
    if (isLoading) return { status: "LOADING" } as const;
    if (!user) return { status: "LOGIN_NEEDED", loginHref: toLoginHref("providers", pathname) } as const;
    return { status: user.role === "DRIVER" ? "OPEN" : "WRONG_ACCOUNT" } as const;
  }
  const gate = toGate();
  const isOpen = gate.status === "OPEN" || gate.status === "LOADING";
  const accountItems = toAccountItems(isOpen ? [{ href: "/driver/documents", label: "Driving licence" }, ROLES_PAGE] : []);
  const frame: ConsoleFrame = { sections: isOpen ? DRIVER_SECTIONS : [], currentHref: pathname, user, accountItems, onLogout };
  return { gate, frame };
}
