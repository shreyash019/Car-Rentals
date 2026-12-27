import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SessionService, SessionUserView } from "@car-rentals/core";

const SESSION_KEY = ["session"];

/** Each app calls this once, with its own service. The hooks are the one place that knows who is logged in. */
export function createSessionHooks(session: Pick<SessionService, "getUser">) {
  function useSession() {
    const { data, isPending } = useQuery({ queryKey: SESSION_KEY, queryFn: () => session.getUser() });
    return { user: data ?? null, isLoading: isPending };
  }

  /** Call after login or logout. Reloads everything, because what a person may see has changed. */
  function useSetSession() {
    const queryClient = useQueryClient();
    return useCallback(
      (user: SessionUserView | null) => {
        queryClient.setQueryData(SESSION_KEY, user);
        void queryClient.invalidateQueries();
      },
      [queryClient],
    );
  }
  return { useSession, useSetSession };
}
