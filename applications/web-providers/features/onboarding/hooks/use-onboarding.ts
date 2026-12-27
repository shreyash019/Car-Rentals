import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@car-rentals/ui";
import { useCodeForm, useSignUpForm } from "@car-rentals/web-kit";
import { useSession, useSetSession } from "@/features/auth";
import { useAccount } from "@/features/business";
import { services } from "@/lib/services";

const PATH = "/onboarding";
const STEPS = [{ title: "Account" }, { title: "Email" }, { title: "Business" }, { title: "Papers" }];

/** The step comes from the link and the saved data, so a reload never loses the place. */
export function useOnboarding() {
  const { user, isLoading } = useSession();
  const hasCode = useSearchParams().get("id") !== null;
  const account = useAccount();

  if (isLoading) return { status: "LOADING" } as const;
  if (!user) return { status: hasCode ? "CODE" : "SIGN_UP", steps: STEPS, current: hasCode ? 1 : 0 } as const;
  if (user.role !== "PARTNER") return { status: "WRONG_ACCOUNT" } as const;
  if (account.status !== "READY") return account;
  const { step } = account.data;
  return { status: step === "DONE" ? "DONE" : "BUSINESS", steps: STEPS, current: { DETAILS: 2, PAPERS: 3, DONE: 4 }[step], account: account.data } as const;
}

export function useAccountStep() {
  const router = useRouter();
  return useSignUpForm({
    send: (form) => services.session.register(form, "PARTNER"),
    onCodeSent: (verificationId) => router.push(`${PATH}?id=${encodeURIComponent(verificationId)}`),
  });
}

/** The link holds the ID of the code, never the email. */
export function useCodeStep() {
  const router = useRouter();
  const verificationId = useSearchParams().get("id");
  const setSession = useSetSession();
  return useCodeForm({
    session: services.session,
    verificationId,
    onVerified(user) {
      setSession(user);
      toast.success(`Welcome, ${user.firstName}`, { description: "Now tell us about your business." });
      router.replace(PATH);
    },
  });
}
