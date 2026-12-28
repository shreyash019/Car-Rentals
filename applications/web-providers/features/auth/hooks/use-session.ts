"use client";

import { createSessionHooks, site } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const hooks = createSessionHooks(services.session);
export const { useSession, useSetSession, useWrongAccount } = hooks;

/** Leaves this app: the login is on the customer site. */
export function useLogout() {
  const { logOut, isLoggingOut } = hooks.useLogout();
  return { onLogout: () => logOut(() => site.open("/login")), isLoggingOut };
}
