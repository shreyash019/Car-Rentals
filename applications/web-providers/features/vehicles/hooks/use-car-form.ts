import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { carFormSchema, toUserError, type CarForm, type CarFormInput, type PartnerCarView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const EMPTY: CarFormInput = { name: "", type: "", plate: "", year: "", seats: "", transmission: "", fuel: "", centreId: "", dailyRate: "" };

/** Adds a car, or changes `car`. */
export function useCarForm(car?: Pick<PartnerCarView, "id" | "form" | "check">, onDone?: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const options = toLoadable(useQuery({ queryKey: ["car-form-options"], queryFn: () => services.partnerCars.getFormOptions() }));
  const { register, handleSubmit, reset, formState } = useForm<CarFormInput, unknown, CarForm>({
    resolver: zodResolver(carFormSchema),
    defaultValues: car?.form ?? EMPTY,
  });
  const save = useMutation({
    async mutationFn(form: CarForm) {
      if (!car) return services.partnerCars.create(form);
      await services.partnerCars.update(car.id, form);
      return { vehicleId: car.id };
    },
    async onSuccess({ vehicleId }) {
      await queryClient.invalidateQueries();
      if (car) {
        toast.success("Your changes are saved");
        onDone?.();
      } else {
        toast.success("The car is added", { description: "Now add its papers." });
        router.push(`/vehicles/${vehicleId}`);
      }
    },
  });
  useOnLeave(() => {
    save.reset();
    reset();
  });
  if (options.status !== "READY") return options;

  const { errors } = formState;
  const error = save.error && toUserError(save.error);
  const isPlateTaken = error?.code === "PLATE_TAKEN";
  return {
    status: "READY",
    options: options.data,
    /** The rest of an approved car was checked, so it stays. */
    hasOnlyPrice: car?.check.isApproved ?? false,
    fields: {
      name: register("name"),
      type: register("type"),
      plate: register("plate"),
      year: register("year"),
      seats: register("seats"),
      transmission: register("transmission"),
      fuel: register("fuel"),
      centreId: register("centreId"),
      dailyRate: register("dailyRate"),
    },
    errors: {
      name: errors.name?.message,
      type: errors.type?.message,
      plate: errors.plate?.message ?? (isPlateTaken ? error.message : undefined),
      year: errors.year?.message,
      seats: errors.seats?.message,
      transmission: errors.transmission?.message,
      fuel: errors.fuel?.message,
      centreId: errors.centreId?.message,
      dailyRate: errors.dailyRate?.message,
    },
    formError: isPlateTaken ? undefined : error?.message,
    submitLabel: car ? "Save changes" : "Add car",
    isBusy: save.isPending || (!car && save.isSuccess),
    onSubmit: handleSubmit((form) => save.mutate(form)),
    onCancel: onDone,
  } as const;
}
export type CarFormState = Extract<ReturnType<typeof useCarForm>, { status: "READY" }>;
