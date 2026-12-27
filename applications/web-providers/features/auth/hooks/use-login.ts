import { useRouter, useSearchParams } from "next/navigation";
import type { LoginForm, SessionUserView } from "@car-rentals/core";
import { safeNext, useLoginForm } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { isDriverPath, toHomeHref } from "./home";
import { useSession, useSetSession } from "./use-session";

/** `samples` are logins that people can use in the demo. */
export function useLogin(samples?: { partner: LoginForm; driver: LoginForm }) {
  const router = useRouter();
  const wanted = safeNext(useSearchParams().get("next"));
  const isForDrivers = isDriverPath(wanted);
  const session = useSession();
  const setSession = useSetSession();

  /** The page they came for, unless it belongs to the other role. */
  function toNext(role?: SessionUserView["role"]) {
    const isRightArea = wanted !== "/" && isForDrivers === (role === "DRIVER");
    return isRightArea ? wanted : (toHomeHref(role) ?? "/dashboard");
  }

  const { isUntouched, ...form } = useLoginForm({
    session: services.session,
    sample: isForDrivers ? samples?.driver : samples?.partner,
    onLoggedIn(user) {
      setSession(user);
      router.replace(toNext(user.role));
    },
  });
  return { ...form, isForDrivers, loggedInAs: isUntouched ? session.user?.name : undefined, continueHref: toNext(session.user?.role) };
}
export type LoginState = ReturnType<typeof useLogin>;
