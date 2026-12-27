import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { startCodeFormSchema, toUserError, type StartCodeForm } from "@car-rentals/core";
import { useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { useTripChange } from "./use-trip-change";

/** The start code of the customer. */
export function useStartTrip(tripId: string) {
  const { control, setValue, handleSubmit, reset, formState } = useForm<StartCodeForm>({
    resolver: zodResolver(startCodeFormSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control, name: "code" });
  const start = useTripChange<StartCodeForm>(tripId, (trips, form) => trips.start(tripId, form));
  const error = start.error && toUserError(start.error);
  const isWrong = error?.code === "INVALID_CODE";
  // After a wrong code, the empty field is ready for the next try.
  const formRef = useFocusFirstError(isWrong ? start.submittedAt : 0);
  useOnLeave(() => {
    start.reset();
    reset();
  });
  return {
    formRef,
    code,
    codeError: formState.errors.code?.message ?? (isWrong ? "This isn't the right code. Ask the customer again." : undefined),
    onCodeChange(value: string) {
      start.reset();
      setValue("code", value, { shouldValidate: formState.isSubmitted });
    },
    formError: isWrong ? undefined : error?.message,
    isBusy: start.isPending,
    onSubmit: handleSubmit((form) => start.mutate(form, { onError: () => setValue("code", "") })),
  };
}
export type StartTripState = ReturnType<typeof useStartTrip>;
