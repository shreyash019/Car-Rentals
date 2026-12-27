"use client";

import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { useSession } from "@/features/auth";
import { services } from "@/lib/services";

const ASK_WHILE_CHECKED_MS = 5_000;

export const licenceKey = (userId?: string) => ["licence", userId];

/** Driving licence of the person who is logged in. Asks for news while it is being checked. */
export function useLicence() {
  const { user } = useSession();
  return toLoadable(
    useQuery({
      queryKey: licenceKey(user?.id),
      queryFn: () => services.licence.get(),
      enabled: user !== null,
      refetchInterval: ({ state }) => (state.data?.isBeingChecked ? ASK_WHILE_CHECKED_MS : false),
    }),
  );
}
