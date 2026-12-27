"use client";

import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { useSession } from "@/features/auth";
import { services } from "@/lib/services";

/** Messages of the customer who is logged in. Loads nothing for anyone else. */
export function useNotifications() {
  const { user } = useSession();
  return toLoadable(
    useQuery({
      queryKey: ["notifications", user?.id],
      queryFn: () => services.notifications.list(),
      enabled: user?.role === "CUSTOMER",
    }),
  );
}
