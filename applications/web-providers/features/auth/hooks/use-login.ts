import { useRouter, useSearchParams } from "next/navigation";
import type { LoginForm } from "@car-rentals/core";
import { safeNext, useLoginForm } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useSession, useSetSession } from "./use-session";

const HOME = "/dashboard";

/** `sample` is a login that people can use in the demo. */
export function useLogin(sample?: LoginForm) {
  const router = useRouter();
  const wanted = safeNext(useSearchParams().get("next"));
  const next = wanted === "/" ? HOME : wanted;
  const session = useSession();
  const setSession = useSetSession();
  const { isUntouched, ...form } = useLoginForm({
    session: services.session,
    sample,
    onLoggedIn(user) {
      setSession(user);
      router.replace(next);
    },
  });
  return { ...form, loggedInAs: isUntouched ? session.user?.name : undefined, continueHref: next };
}
export type LoginState = ReturnType<typeof useLogin>;
