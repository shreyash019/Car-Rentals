import { useRouter, useSearchParams } from "next/navigation";
import { safeNext, useSignUpForm, withNext } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useSession } from "./use-session";

export function useRegister() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const form = useSignUpForm({
    send: (values) => services.session.register(values),
    onCodeSent: (verificationId) => router.push(withNext(`/verify?id=${encodeURIComponent(verificationId)}`, next)),
  });
  return { form, loggedInAs: session.user?.name, continueHref: next, loginHref: withNext("/login", next) };
}
export type RegisterState = ReturnType<typeof useRegister>;
