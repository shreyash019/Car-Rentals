import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { problemFormSchema, toUserError, SUPPORT_TOPIC_OPTIONS, type ProblemForm, type ProblemFormValues } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export function useReportProblem() {
  const router = useRouter();
  const queryClient = useQueryClient();
  /** Set when the form was opened from a booking. */
  const bookingId = useSearchParams().get("booking") ?? undefined;
  const values: ProblemFormValues = { topic: bookingId ? "BOOKING" : "", text: "" };
  const { register, handleSubmit, reset, formState } = useForm<ProblemFormValues, unknown, ProblemForm>({ resolver: zodResolver(problemFormSchema), values });
  const { errors, submitCount } = formState;
  const report = useMutation({
    mutationFn: (form: ProblemForm) => services.support.report(form, bookingId),
    async onSuccess(problem) {
      toast.success("We have your message", { description: "We answer as soon as we can. You see it here and in your messages." });
      await queryClient.invalidateQueries({ queryKey: ["problems"] });
      router.replace(`/account/problems/${problem.id}`);
    },
  });
  // The next problem starts with an empty form.
  useOnLeave(() => {
    report.reset();
    reset();
  });
  return {
    formRef: useFocusFirstError(submitCount),
    bookingId,
    topics: SUPPORT_TOPIC_OPTIONS,
    fields: { topic: register("topic"), text: register("text") },
    errors: { topic: errors.topic?.message, text: errors.text?.message },
    formError: report.error && toUserError(report.error).message,
    isBusy: report.isPending || report.isSuccess,
    onSubmit: handleSubmit((form) => report.mutate(form)),
  };
}
export type ReportProblemState = ReturnType<typeof useReportProblem>;
