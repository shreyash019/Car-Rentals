import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { finishFormSchema, toUserError, type FinishForm } from "@car-rentals/core";
import { useOnLeave } from "@car-rentals/web-kit";
import { useTripChange } from "./use-trip-change";

/** A cab trip only needs a click. For an hourly trip, the driver reports the km. */
export function useFinishTrip(tripId: string) {
  const { register, handleSubmit, reset, formState } = useForm<FinishForm>({ resolver: zodResolver(finishFormSchema), defaultValues: { km: "" } });
  const finish = useTripChange<FinishForm | undefined>(tripId, (trips, form) => trips.finish(tripId, form));
  useOnLeave(() => {
    finish.reset();
    reset();
  });
  return {
    kmField: register("km"),
    kmError: formState.errors.km?.message,
    formError: finish.error && toUserError(finish.error).message,
    isBusy: finish.isPending,
    onSubmit: handleSubmit((form) => finish.mutate(form)),
    onFinish: async () => void (await finish.mutateAsync(undefined)),
  };
}
export type FinishTripState = ReturnType<typeof useFinishTrip>;
