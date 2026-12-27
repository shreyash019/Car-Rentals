import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { toUserError, verifyFormSchema, type SessionService, type SessionUserView, type VerifyForm } from "@car-rentals/core";
import { useOnLeave } from "./use-on-leave";
import { useResendCode } from "./use-resend-code";

type CodeFormOptions = {
  session: Pick<SessionService, "verifyRegistration" | "resendCode">;
  /** ID of the code that was sent. null when the link has none. */
  verificationId: string | null;
  onVerified: (user: SessionUserView) => void;
};

/** The code that proves someone owns the email of a new account. */
export function useCodeForm({ session, verificationId, onVerified }: CodeFormOptions) {
  const { isResending, resendCode } = useResendCode(session);
  const { control, setValue, handleSubmit, reset, formState } = useForm<VerifyForm>({
    resolver: zodResolver(verifyFormSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control, name: "code" });
  const verify = useMutation({
    mutationFn: ({ id, form }: { id: string; form: VerifyForm }) => session.verifyRegistration(id, form),
    onSuccess: onVerified,
  });
  useOnLeave(() => {
    verify.reset();
    reset();
  });

  return {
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
  };
}
export type CodeFormState = ReturnType<typeof useCodeForm>;
