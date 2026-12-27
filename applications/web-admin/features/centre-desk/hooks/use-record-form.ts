import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { FUEL_OPTIONS, toCarRecordFormSchema, toUserError, type CarRecordForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const MAX_SIZE = 5 * 1024 * 1024;
const EMPTY: CarRecordForm = { km: "", fuel: "", photos: [], note: "", licenceSeen: false };

const ACTIONS = {
  handover: { save: services.centreDesk.handOver, doneMessage: "The customer has the car" },
  return: { save: services.centreDesk.takeBack, doneMessage: "The car is back" },
};

type RecordFormOptions = { bookingId: string; moment: keyof typeof ACTIONS; /** Only at the return. */ handoverKm?: number };

/** How the car looks when it changes hands. Only the names of the photos leave the browser. */
export function useRecordForm({ bookingId, moment, handoverKm }: RecordFormOptions) {
  const { save, doneMessage } = ACTIONS[moment];
  const queryClient = useQueryClient();
  // The upload keeps its own list, so a new key empties it.
  const [uploadKey, setUploadKey] = useState(0);
  const { register, setValue, handleSubmit, reset, formState } = useForm<CarRecordForm>({
    resolver: zodResolver(toCarRecordFormSchema(handoverKm)),
    defaultValues: EMPTY,
  });
  const { errors, submitCount, isSubmitted } = formState;
  const action = useMutation({
    mutationFn: (form: CarRecordForm) => save(bookingId, form),
    async onSuccess() {
      await queryClient.invalidateQueries();
      toast.success(doneMessage);
    },
  });
  useOnLeave(() => {
    action.reset();
    reset();
    setUploadKey((key) => key + 1);
  });
  return {
    formRef: useFocusFirstError(submitCount),
    // In the order of the page: the form library moves focus to the first one with a problem.
    fields: { licenceSeen: register("licenceSeen"), km: register("km"), fuel: register("fuel"), note: register("note") },
    fuelOptions: FUEL_OPTIONS,
    photos: {
      uploadKey,
      maxSize: MAX_SIZE,
      onFiles(files: File[]) {
        const names = files.every((file) => file.size <= MAX_SIZE) ? files.map((file) => file.name) : [];
        setValue("photos", names, { shouldValidate: isSubmitted });
      },
    },
    errors: {
      km: errors.km?.message,
      fuel: errors.fuel?.message,
      photos: errors.photos?.message,
      note: errors.note?.message,
      licenceSeen: errors.licenceSeen?.message,
    },
    formError: action.error && toUserError(action.error).message,
    isBusy: action.isPending,
    onSubmit: handleSubmit((form) => action.mutate(form)),
  };
}
export type RecordFormState = ReturnType<typeof useRecordForm>;
