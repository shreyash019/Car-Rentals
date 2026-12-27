import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { replyFormSchema, toUserError, type ReplyForm } from "@car-rentals/core";
import { useFocusFirstError } from "./use-focus-first-error";
import { useOnLeave } from "./use-on-leave";

/** One message in a conversation. `onSent` loads the new data, and the button waits for it. */
export function useReplyForm({ send, onSent }: { send: (form: ReplyForm) => Promise<unknown>; onSent: () => Promise<unknown> }) {
  const { register, handleSubmit, reset, formState } = useForm<ReplyForm>({ resolver: zodResolver(replyFormSchema), defaultValues: { text: "" } });
  const save = useMutation({
    mutationFn: send,
    async onSuccess() {
      await onSent();
      reset();
    },
  });
  useOnLeave(() => {
    save.reset();
    reset();
  });
  return {
    formRef: useFocusFirstError(formState.submitCount),
    field: register("text"),
    error: formState.errors.text?.message,
    formError: save.error && toUserError(save.error).message,
    isBusy: save.isPending,
    onSubmit: handleSubmit((form) => save.mutate(form)),
  };
}
export type ReplyFormState = ReturnType<typeof useReplyForm>;
