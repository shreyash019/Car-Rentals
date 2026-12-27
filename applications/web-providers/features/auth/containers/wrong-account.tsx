"use client";

import { useLogout } from "../hooks/use-logout";
import { useSession } from "../hooks/use-session";
import { WrongAccountView } from "../views/wrong-account-view";

/** For people who are logged in, but not as a partner. */
export function WrongAccount() {
  const { user } = useSession();
  return <WrongAccountView name={user?.name ?? ""} roleLabel={user?.roleLabel ?? ""} {...useLogout()} />;
}
