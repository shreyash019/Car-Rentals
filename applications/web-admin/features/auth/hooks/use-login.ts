import { useRouter, useSearchParams } from "next/navigation";
import type { LoginForm, SessionUserView } from "@car-rentals/core";
import { safeNext, useLoginForm } from "@car-rentals/web-kit";
import { DESK_PATH, isDeskPath } from "@/lib/links";
import { services } from "@/lib/services";
import { useSession, useSetSession } from "./use-session";

/** Centre staff can only open their own pages, so they never land on one for admins. */
const toHome = (user: SessionUserView, next: string) => (user.role === "CENTRE_STAFF" && !isDeskPath(next) ? DESK_PATH : next);

/** `sample` is a login that people can use in the demo. */
export function useLogin(sample?: LoginForm) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const setSession = useSetSession();
  const { isUntouched, ...form } = useLoginForm({
    session: services.session,
    sample,
    onLoggedIn(user) {
      setSession(user);
      router.replace(toHome(user, next));
    },
  });
  return { ...form, loggedInAs: isUntouched ? session.user?.name : undefined, continueHref: session.user ? toHome(session.user, next) : next };
}
export type LoginState = ReturnType<typeof useLogin>;
