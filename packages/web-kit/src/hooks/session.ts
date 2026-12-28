import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type SessionService, type SessionUserView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toStartPage } from "./areas";
import { site } from "./site";

const SESSION_KEY = ["session"];

/** Each app calls this once, with its own service. The hooks are the one place that knows who is logged in. */
export function createSessionHooks(session: Pick<SessionService, "getUser" | "logout">) {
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

  /** `logOut(onDone)`: what to do afterwards, e.g. open another page. */
  function useLogout() {
    const setSession = useSetSession();
    const { mutate, isPending } = useMutation<void, Error, (() => void) | undefined>({
      mutationFn: () => session.logout(),
      onSuccess(_, onDone) {
        setSession(null);
        onDone?.();
      },
      onError: (error) => toast.error("We couldn't log you out", { description: toUserError(error).message }),
    });
    return { logOut: mutate, isLoggingOut: isPending };
  }

  /** For a page of another role. `loginHref` brings people back to it. Null while nobody is logged in. */
  function useWrongAccount(loginHref: string) {
    const { user } = useSession();
    const { logOut, isLoggingOut } = useLogout();
    if (!user) return null;
    return {
      name: user.name,
      roleLabel: user.roleLabel,
      startPage: toStartPage(user.role),
      isLoggingOut,
      onUseOtherAccount: () => logOut(() => site.open(loginHref)),
    };
  }
  return { useSession, useSetSession, useLogout, useWrongAccount };
}
