import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { COUNTRY_CODES, driverFormSchema, toUserError, type DriverForm, type PartnerDriverView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { COUNTRY_OPTIONS, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const EMPTY: DriverForm = { name: "", email: "", countryCode: COUNTRY_CODES[0], phone: "" };

/** Adds a driver, or changes `driver`. */
export function useDriverForm(driver?: Pick<PartnerDriverView, "id" | "form" | "check">, onDone?: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState } = useForm<DriverForm>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: driver?.form ?? EMPTY,
  });
  const save = useMutation({
    async mutationFn(form: DriverForm) {
      if (!driver) return services.partnerDrivers.create(form);
      await services.partnerDrivers.update(driver.id, form);
      return { driverId: driver.id };
    },
    async onSuccess({ driverId }) {
      await queryClient.invalidateQueries();
      if (driver) {
        toast.success("Your changes are saved");
        onDone?.();
      } else {
        toast.success("The driver is added", { description: "Now add the driving licence." });
        router.push(`/drivers/${driverId}`);
      }
    },
  });
  useOnLeave(() => {
    save.reset();
    reset();
  });

  const { errors } = formState;
  const error = save.error && toUserError(save.error);
  const isEmailTaken = error?.code === "ACCOUNT_EXISTS";
  return {
    /** The name of an approved driver was checked, so it stays. */
    isNameFixed: driver?.check.isApproved ?? false,
    /** The email is the login of the driver, so it stays from the start. */
    isEmailFixed: driver !== undefined,
    countryCodes: COUNTRY_OPTIONS,
    fields: { name: register("name"), email: register("email"), countryCode: register("countryCode"), phone: register("phone") },
    errors: {
      name: errors.name?.message,
      email: errors.email?.message ?? (isEmailTaken ? "This email already has an account. Ask the driver for another one." : undefined),
      phone: errors.phone?.message,
    },
    formError: isEmailTaken ? undefined : error?.message,
    submitLabel: driver ? "Save changes" : "Add driver",
    isBusy: save.isPending || (!driver && save.isSuccess),
    onSubmit: handleSubmit((form) => save.mutate(form)),
    onCancel: onDone,
  };
}
export type DriverFormState = ReturnType<typeof useDriverForm>;
