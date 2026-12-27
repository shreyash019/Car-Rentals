import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { centreFormSchema, toUserError, type AdminCentreView, type CentreForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { COUNTRY_OPTIONS, toLoadable, useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const KEY = ["admin", "centres"];

export const useCentreList = () => toLoadable(useQuery({ queryKey: KEY, queryFn: () => services.adminSettings.listCentres() }));

export const useCentre = (centreId: string) => toLoadable(useQuery({ queryKey: [...KEY, centreId], queryFn: () => services.adminSettings.getCentre(centreId) }));

export function useCentreForm({ id, form }: AdminCentreView) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState } = useForm<CentreForm>({ resolver: zodResolver(centreFormSchema), values: form });
  const { errors, isDirty, submitCount } = formState;
  const save = useMutation({
    mutationFn: (values: CentreForm) => services.adminSettings.saveCentre(id, values),
    async onSuccess() {
      await queryClient.invalidateQueries();
      toast.success("The centre is saved");
    },
  });
  useOnLeave(() => {
    save.reset();
    reset();
  });
  return {
    formRef: useFocusFirstError(submitCount),
    countryCodes: COUNTRY_OPTIONS,
    fields: {
      name: register("name"),
      address: register("address"),
      countryCode: register("countryCode"),
      phone: register("phone"),
      opensAt: register("opensAt"),
      closesAt: register("closesAt"),
    },
    errors: { name: errors.name?.message, address: errors.address?.message, phone: errors.phone?.message, opensAt: errors.opensAt?.message, closesAt: errors.closesAt?.message },
    formError: save.error && toUserError(save.error).message,
    isBusy: save.isPending,
    canSave: isDirty,
    onSubmit: handleSubmit((values) => save.mutate(values)),
  };
}
export type CentreFormState = ReturnType<typeof useCentreForm>;
