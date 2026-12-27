import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { VEHICLE_TYPE_LABELS, ratesFormSchema, toUserError, type RatesForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable, useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const TYPES = ["HATCHBACK", "SEDAN", "SUV", "PREMIUM"] as const satisfies (keyof RatesForm["cab"])[];

export const useRates = () => toLoadable(useQuery({ queryKey: ["admin", "rates"], queryFn: () => services.adminSettings.getRates() }));

export function useRatesForm(rates: RatesForm) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState } = useForm<RatesForm>({ resolver: zodResolver(ratesFormSchema), values: rates });
  const { errors, isDirty, submitCount } = formState;
  const save = useMutation({
    mutationFn: (form: RatesForm) => services.adminSettings.saveRates(form),
    async onSuccess() {
      await queryClient.invalidateQueries();
      toast.success("The new prices are saved");
    },
  });
  // Changes that weren't saved are gone after leaving the page.
  useOnLeave(() => {
    save.reset();
    reset();
  });
  return {
    formRef: useFocusFirstError(submitCount),
    groups: [
      {
        id: "cab",
        title: "Cab",
        rows: TYPES.map((type) => ({
          id: type,
          label: VEHICLE_TYPE_LABELS[type],
          fields: [
            { label: "Base fare", field: register(`cab.${type}.base`), error: errors.cab?.[type]?.base?.message },
            { label: "Per km", field: register(`cab.${type}.perKm`), error: errors.cab?.[type]?.perKm?.message },
          ],
        })),
      },
      {
        id: "hourly",
        title: "Hourly with driver",
        rows: TYPES.map((type) => ({
          id: type,
          label: VEHICLE_TYPE_LABELS[type],
          fields: [
            { label: "Per hour", field: register(`hourly.${type}.perHour`), error: errors.hourly?.[type]?.perHour?.message },
            { label: "Per km", field: register(`hourly.${type}.perKm`), error: errors.hourly?.[type]?.perKm?.message },
          ],
        })),
      },
    ],
    fields: { deposit: register("deposit"), depositKept: register("depositKept"), lateFee: register("lateFee"), fuelFee: register("fuelFee"), tax: register("tax") },
    errors: { deposit: errors.deposit?.message, depositKept: errors.depositKept?.message, lateFee: errors.lateFee?.message, fuelFee: errors.fuelFee?.message, tax: errors.tax?.message },
    formError: save.error && toUserError(save.error).message,
    isBusy: save.isPending,
    canSave: isDirty,
    onSubmit: handleSubmit((form) => save.mutate(form)),
  };
}
export type RatesFormState = ReturnType<typeof useRatesForm>;
