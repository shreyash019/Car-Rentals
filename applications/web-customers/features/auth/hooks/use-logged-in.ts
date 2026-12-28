import { toPageAfterLogin, toPageRole } from "@car-rentals/web-kit";
import { useLogout, useSession } from "./use-session";

/** For the login and sign-up pages, when someone is logged in already. Otherwise null. */
export function useLoggedIn(next: string) {
  const { user } = useSession();
  const { logOut, isLoggingOut } = useLogout();
  if (!user) return null;
  return {
    name: user.name,
    roleLabel: user.roleLabel,
    continueHref: toPageAfterLogin(user.role, next),
    /** They asked for a page that this account can't open. */
    needsOtherAccount: next !== "/" && toPageRole(next) !== user.role,
    isLoggingOut,
    onUseOtherAccount: () => logOut(undefined),
  };
}
export type LoggedInState = NonNullable<ReturnType<typeof useLoggedIn>>;
