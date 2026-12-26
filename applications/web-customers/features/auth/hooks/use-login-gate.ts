import { useLoginLinks } from "./use-login-links";
import { useSession } from "./use-session";

export function useLoginGate() {
  const { user, isLoading } = useSession();
  return { status: isLoading ? "LOADING" : user ? "OPEN" : "LOGIN_NEEDED", ...useLoginLinks() } as const;
}
