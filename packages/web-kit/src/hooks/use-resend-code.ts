import { useMutation } from "@tanstack/react-query";
import { toUserError, type SessionService } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";

export function useResendCode(session: Pick<SessionService, "resendCode">) {
  const resend = useMutation({
    mutationFn: (verificationId: string) => session.resendCode(verificationId),
    onSuccess: () => toast.success("We sent you a new code"),
    onError: (error) => toast.error("We couldn't send a new code", { description: toUserError(error).message }),
  });
  return { isResending: resend.isPending, resendCode: resend.mutate };
}
