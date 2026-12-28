"use client";

import { createSessionHooks, site, toLoginDoor } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const hooks = createSessionHooks(services.session);
export const { useSession, useSetSession, useWrongAccount } = hooks;

/** Leaves this app: the login is on the customer site. It opens with the title for this role. */
export function useLogout() {
  const { user } = hooks.useSession();
  const { logOut, isLoggingOut } = hooks.useLogout();
  const door = toLoginDoor(user?.role ?? "CUSTOMER");
  return { onLogout: () => logOut(() => site.open(door)), isLoggingOut };
}
