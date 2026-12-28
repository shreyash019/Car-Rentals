import { useSession } from "@/features/auth";
import { useConsole } from "./use-console";
import { useDriverConsole } from "./use-driver-console";

/** The reader's own frame, for a page that partners and drivers share. Nothing is closed here. */
export function useOpenConsole() {
  const { user, isLoading } = useSession();
  const partner = useConsole();
  const driver = useDriverConsole();
  if (user?.role === "DRIVER") return { area: "drivers", frame: driver.frame } as const;
  // Before the user is known there is no menu, so nobody sees the menu of another role.
  return { area: "partners", frame: isLoading ? { ...partner.frame, sections: [] } : partner.frame } as const;
}
