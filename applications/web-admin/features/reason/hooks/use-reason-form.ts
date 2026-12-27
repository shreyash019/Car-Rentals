import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { reasonFormSchema, toUserError, type ReasonForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";

/** A serious action: it opens a form first, and needs a reason that the person reads. */
export function useReasonForm({ save, doneMessage }: { save: (form: ReasonForm) => Promise<unknown>; doneMessage: string }) {
  const queryClient = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const { register, handleSubmit, reset, formState } = useForm<ReasonForm>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: "" } });
  const action = useMutation({
    mutationFn: save,
    async onSuccess() {
      await queryClient.invalidateQueries();
      stop();
      toast.success(doneMessage);
    },
  });
  function stop() {
    action.reset();
    reset();
    setOpen(false);
  }
  useOnLeave(stop);
  return {
    isOpen,
    onOpen: () => setOpen(true),
    onCancel: stop,
    formRef: useFocusFirstError(formState.submitCount),
    field: register("reason"),
    error: formState.errors.reason?.message,
    formError: action.error && toUserError(action.error).message,
    isBusy: action.isPending,
    onSubmit: handleSubmit((form) => action.mutate(form)),
  };
}
export type ReasonFormState = ReturnType<typeof useReasonForm>;
