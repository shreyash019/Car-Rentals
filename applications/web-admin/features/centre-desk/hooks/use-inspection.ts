import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useController, useForm } from "react-hook-form";
import { inspectionFormSchema, toUserError, type InspectionForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const DAMAGE_OPTIONS = [
  { value: "NO", label: "No new damage" },
  { value: "YES", label: "There is new damage" },
];

const errorText = (error: unknown) => (error ? toUserError(error).message : undefined);

/** Moves focus to a part of the page when it appears. */
const focusOnShow = (element: HTMLElement | null) => element?.focus();

/** Two steps, because it can't be undone: say what is damaged, then look at the money and finish. */
export function useInspection(bookingId: string) {
  const queryClient = useQueryClient();
  const { control, register, handleSubmit, getValues, reset, formState } = useForm<InspectionForm>({
    resolver: zodResolver(inspectionFormSchema),
    defaultValues: { damage: "", amount: "", description: "" },
  });
  const { errors, submitCount } = formState;
  const damage = useController({ control, name: "damage" }).field;
  const preview = useMutation({ mutationFn: (form: InspectionForm) => services.centreDesk.preview(bookingId, form) });
  const finish = useMutation({
    mutationFn: () => services.centreDesk.inspect(bookingId, getValues()),
    async onSuccess() {
      await queryClient.invalidateQueries();
      toast.success("The inspection is finished");
    },
  });
  function change() {
    finish.reset();
    preview.reset();
  }
  useOnLeave(() => {
    change();
    reset();
  });
  return {
    form: {
      formRef: useFocusFirstError(submitCount),
      damage: { name: damage.name, value: damage.value, options: DAMAGE_OPTIONS, onChange: (value: string) => damage.onChange(value), error: errors.damage?.message },
      hasDamage: damage.value === "YES",
      fields: { amount: register("amount"), description: register("description") },
      errors: { amount: errors.amount?.message, description: errors.description?.message },
      formError: errorText(preview.error),
      isBusy: preview.isPending,
      onSubmit: handleSubmit((form) => preview.mutate(form)),
    },
    result: preview.data && {
      ...preview.data,
      headingRef: focusOnShow,
      error: errorText(finish.error),
      isBusy: finish.isPending,
      onFinish: () => finish.mutate(),
      onChange: change,
    },
  };
}
type InspectionState = ReturnType<typeof useInspection>;
export type InspectionFormState = InspectionState["form"];
export type InspectionResult = NonNullable<InspectionState["result"]>;
