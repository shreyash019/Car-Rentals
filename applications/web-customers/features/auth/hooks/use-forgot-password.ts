import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import {
  forgotPasswordFormSchema,
  resetPasswordFormSchema,
  toUserError,
  type ForgotPasswordForm,
  type ResetPasswordForm,
} from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";
import { useOnLeave } from "@/lib/use-on-leave";
import { safeNext, withNext } from "./safe-next";
import { useResendCode } from "./use-resend-code";

/** First ask for the email, then for the code and a new password. */
export function useForgotPassword() {
  const router = useRouter();
  const loginHref = withNext("/login", safeNext(useSearchParams().get("next")));
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { isResending, resendCode } = useResendCode();

  const emailForm = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordFormSchema), defaultValues: { email: "" } });
  const request = useMutation({ mutationFn: (form: ForgotPasswordForm) => services.session.requestPasswordReset(form) });
  const verificationId = request.data?.verificationId;

  const resetForm = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { code: "", password: "", confirmPassword: "" },
  });
  const code = useWatch({ control: resetForm.control, name: "code" });
  const reset = useMutation({
    mutationFn: ({ id, form }: { id: string; form: ResetPasswordForm }) => services.session.resetPassword(id, form),
    onSuccess() {
      toast.success("Your password was changed", { description: "Please log in." });
      router.replace(loginHref);
    },
  });
  useOnLeave(() => {
    request.reset();
    reset.reset();
    emailForm.reset();
    resetForm.reset();
    setPasswordVisible(false);
  });
  const { errors, isSubmitted } = resetForm.formState;

  return {
    loginHref,
    emailStep: {
      isDone: verificationId !== undefined,
      field: emailForm.register("email"),
      error: emailForm.formState.errors.email?.message,
      formError: request.error && toUserError(request.error).message,
      isBusy: request.isPending,
      onSubmit: emailForm.handleSubmit((form) => request.mutate(form)),
    },
    resetStep: {
      code,
      onCodeChange: (value: string) => resetForm.setValue("code", value, { shouldValidate: isSubmitted }),
      fields: { password: resetForm.register("password"), confirmPassword: resetForm.register("confirmPassword") },
      errors: {
        code: errors.code?.message,
        password: errors.password?.message,
        confirmPassword: errors.confirmPassword?.message,
      },
      formError: reset.error && toUserError(reset.error).message,
      isBusy: reset.isPending || reset.isSuccess,
      isPasswordVisible,
      onTogglePassword: () => setPasswordVisible((visible) => !visible),
      onSubmit: resetForm.handleSubmit((form) => verificationId && reset.mutate({ id: verificationId, form })),
      isResending,
      onResend: () => verificationId && resendCode(verificationId),
    },
  };
}
export type ForgotPasswordState = ReturnType<typeof useForgotPassword>;
