"use client";

import { toHomeHref } from "../hooks/home";
import { useLogout } from "../hooks/use-logout";
import { useSession } from "../hooks/use-session";
import { WrongAccountView } from "../views/wrong-account-view";

/** For people who are logged in, but with an account of another role. */
export function WrongAccount({ needed }: { needed: "partner" | "driver" }) {
  const { user } = useSession();
  return <WrongAccountView needed={needed} name={user?.name ?? ""} roleLabel={user?.roleLabel ?? ""} homeHref={toHomeHref(user?.role)} {...useLogout()} />;
}
