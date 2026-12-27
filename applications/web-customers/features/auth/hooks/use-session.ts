"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SessionUserView } from "@car-rentals/core";
import { services } from "@/lib/services";

const SESSION_KEY = ["session"];

/** The one place that knows who is logged in. */
export function useSession() {
  const { data, isPending } = useQuery({ queryKey: SESSION_KEY, queryFn: () => services.session.getUser() });
  return { user: data ?? null, isLoading: isPending };
}

/** Call after login or logout. Reloads everything, because what a person may see has changed. */
export function useSetSession() {
  const queryClient = useQueryClient();
  return useCallback(
    (user: SessionUserView | null) => {
      queryClient.setQueryData(SESSION_KEY, user);
      void queryClient.invalidateQueries();
    },
    [queryClient],
  );
}
