import { useRouter, useSearchParams } from "next/navigation";
import { safeNext, useSignUpForm, withNext } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useLoggedIn } from "./use-logged-in";

export function useRegister() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const loggedIn = useLoggedIn(next);
  const form = useSignUpForm({
    send: (values) => services.session.register(values),
    onCodeSent: (verificationId) => router.push(withNext(`/verify?id=${encodeURIComponent(verificationId)}`, next)),
  });
  return { form, loggedIn, loginHref: withNext("/login", next) };
}
export type RegisterState = ReturnType<typeof useRegister>;
