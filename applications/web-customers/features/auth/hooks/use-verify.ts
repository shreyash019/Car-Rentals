import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@car-rentals/ui";
import { safeNext, useCodeForm, withNext } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useSetSession } from "./use-session";

/** Last step of sign-up. The link holds the ID of the code, never the email. */
export function useVerify() {
  const router = useRouter();
  const params = useSearchParams();
  const verificationId = params.get("id");
  const next = safeNext(params.get("next"));
  const setSession = useSetSession();
  const form = useCodeForm({
    session: services.session,
    verificationId,
    onVerified(user) {
      setSession(user);
      toast.success(`Welcome, ${user.firstName}`, { description: "Your account is ready." });
      router.replace(next);
    },
  });
  return { form, hasCode: Boolean(verificationId), registerHref: withNext("/register", next) };
}
export type VerifyState = ReturnType<typeof useVerify>;
