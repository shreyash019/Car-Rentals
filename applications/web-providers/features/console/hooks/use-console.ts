import { usePathname } from "next/navigation";
import { toLoginHref } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";
import { useAccount } from "@/features/business";
import { toAccountItems } from "./account-items";
import { NAV_SECTIONS } from "./nav-sections";

/** Frame of every partner page, and who may see it. The backend checks this again. */
export function useConsole() {
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const account = useAccount();
  const { onLogout } = useLogout();

  function toGate() {
    if (isLoading) return { status: "LOADING" } as const;
    if (!user) return { status: "LOGIN_NEEDED", loginHref: toLoginHref("providers", pathname) } as const;
    if (user.role !== "PARTNER") return { status: "WRONG_ACCOUNT" } as const;
    if (account.status !== "READY") return account;
    return { status: account.data.step === "DONE" ? "OPEN" : "SIGN_UP_NEEDED" } as const;
  }
  const gate = toGate();
  const isOpen = gate.status === "OPEN" || gate.status === "LOADING";
  const accountItems = toAccountItems(isOpen ? [{ href: "/settings", label: "Settings" }] : []);
  return { gate, frame: { sections: isOpen ? NAV_SECTIONS : [], currentHref: pathname, user, accountItems, onLogout } };
}
export type ConsoleFrame = ReturnType<typeof useConsole>["frame"];
