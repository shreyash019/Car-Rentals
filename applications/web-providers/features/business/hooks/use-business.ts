import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { businessFormSchema, toUserError, type BusinessForm, type PartnerAccountView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { COUNTRY_OPTIONS, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

/** Details of the business. They show first, and can change after a click. A new partner starts with the form. */
export function useBusiness({ form, facts, check, step }: PartnerAccountView) {
  const queryClient = useQueryClient();
  const [isChanging, setChanging] = useState(false);
  const { register, handleSubmit, reset, formState } = useForm<BusinessForm>({ resolver: zodResolver(businessFormSchema), values: form });
  const save = useMutation({
    mutationFn: (values: BusinessForm) => services.partner.saveBusiness(values),
    async onSuccess() {
      await queryClient.invalidateQueries();
      setChanging(false);
      toast.success("Your business details are saved");
    },
  });
  const stop = () => {
    save.reset();
    reset();
    setChanging(false);
  };
  useOnLeave(stop);
  const { errors } = formState;
  const isFirstTime = step === "DETAILS";

  return {
    facts,
    isEditing: isFirstTime || isChanging,
    onChange: check.isBeingChecked ? undefined : () => setChanging(true),
    form: {
      /** The name was checked, so it stays. */
      isNameFixed: check.isApproved,
      countryCodes: COUNTRY_OPTIONS,
      fields: {
        name: register("name"),
        contactName: register("contactName"),
        countryCode: register("countryCode"),
        phone: register("phone"),
        address: register("address"),
      },
      errors: {
        name: errors.name?.message,
        contactName: errors.contactName?.message,
        phone: errors.phone?.message,
        address: errors.address?.message,
      },
      formError: save.error && toUserError(save.error).message,
      submitLabel: isFirstTime ? "Continue" : "Save changes",
      isBusy: save.isPending,
      onSubmit: handleSubmit((values) => save.mutate(values)),
      onCancel: isFirstTime ? undefined : stop,
    },
  };
}
export type BusinessState = ReturnType<typeof useBusiness>;
