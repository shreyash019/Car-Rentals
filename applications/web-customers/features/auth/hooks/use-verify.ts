import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { toUserError, verifyFormSchema, type VerifyForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";
import { useOnLeave } from "@/lib/use-on-leave";
import { safeNext, withNext } from "./safe-next";
import { useResendCode } from "./use-resend-code";
import { useSetSession } from "./use-session";

/** Last step of sign-up. The link holds the ID of the code, never the email. */
export function useVerify() {
  const router = useRouter();
  const params = useSearchParams();
  const verificationId = params.get("id");
  const next = safeNext(params.get("next"));
  const setSession = useSetSession();
  const { isResending, resendCode } = useResendCode();
  const { control, setValue, handleSubmit, reset, formState } = useForm<VerifyForm>({
    resolver: zodResolver(verifyFormSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control, name: "code" });
  const verify = useMutation({
    mutationFn: ({ id, form }: { id: string; form: VerifyForm }) => services.session.verifyRegistration(id, form),
    onSuccess(user) {
      setSession(user);
      toast.success(`Welcome, ${user.firstName}`, { description: "Your account is ready." });
      router.replace(next);
    },
  });

  useOnLeave(() => {
    verify.reset();
    reset();
  });

  return {
    hasCode: Boolean(verificationId),
    code,
    codeError: formState.errors.code?.message ?? (verify.error ? toUserError(verify.error).message : undefined),
    onCodeChange(value: string) {
      verify.reset();
      setValue("code", value, { shouldValidate: formState.isSubmitted });
    },
    isBusy: verify.isPending || verify.isSuccess,
    onSubmit: handleSubmit((form) => verificationId && verify.mutate({ id: verificationId, form })),
    isResending,
    onResend: () => verificationId && resendCode(verificationId),
    registerHref: withNext("/register", next),
  };
}
export type VerifyState = ReturnType<typeof useVerify>;
