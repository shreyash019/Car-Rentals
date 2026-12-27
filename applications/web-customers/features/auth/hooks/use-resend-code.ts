import { useMutation } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";

export function useResendCode() {
  const resend = useMutation({
    mutationFn: (verificationId: string) => services.session.resendCode(verificationId),
    onSuccess: () => toast.success("We sent you a new code"),
    onError: (error) => toast.error("We couldn't send a new code", { description: toUserError(error).message }),
  });
  return { isResending: resend.isPending, resendCode: resend.mutate };
}
