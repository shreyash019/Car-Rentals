import { usePathname } from "next/navigation";
import { withNext } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";
import { DRIVER_SECTIONS } from "./nav-sections";
import type { ConsoleFrame } from "./use-console";

/** Frame of every driver page, and who may see it. The backend checks this again. */
export function useDriverConsole() {
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const { onLogout } = useLogout();

  function toGate() {
    if (isLoading) return { status: "LOADING" } as const;
    if (!user) return { status: "LOGIN_NEEDED", loginHref: withNext("/login", pathname) } as const;
    return { status: user.role === "DRIVER" ? "OPEN" : "WRONG_ACCOUNT" } as const;
  }
  const gate = toGate();
  const isOpen = gate.status === "OPEN" || gate.status === "LOADING";
  const frame: ConsoleFrame = { sections: isOpen ? DRIVER_SECTIONS : [], currentHref: pathname, user, onLogout };
  return { gate, frame };
}
