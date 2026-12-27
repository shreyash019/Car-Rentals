"use client";

import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { useSession } from "@/features/auth";
import { services } from "@/lib/services";

const ASK_WHILE_CHECKED_MS = 5_000;

/** The business of the partner who is logged in. Asks for news while it is being checked. */
export function useAccount() {
  const { user } = useSession();
  return toLoadable(
    useQuery({
      queryKey: ["partner", "account", user?.id],
      queryFn: () => services.partner.getAccount(),
      enabled: user?.role === "PARTNER",
      refetchInterval: ({ state }) => (state.data?.check.isBeingChecked ? ASK_WHILE_CHECKED_MS : false),
    }),
  );
}
