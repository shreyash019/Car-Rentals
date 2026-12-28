import { useLoginLinks } from "./use-login-links";
import { useSession, useWrongAccount } from "./use-session";

/** Who may see a page of a customer. The backend checks this again. */
export function useLoginGate() {
  const { user, isLoading } = useSession();
  const links = useLoginLinks();
  const wrongAccount = useWrongAccount(links.loginHref);
  if (isLoading) return { status: "LOADING" } as const;
  if (!user || !wrongAccount) return { status: "LOGIN_NEEDED", ...links } as const;
  return user.role === "CUSTOMER" ? ({ status: "OPEN" } as const) : ({ status: "WRONG_ACCOUNT", account: wrongAccount } as const);
}
