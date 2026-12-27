import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError, type CheckView, type PaperView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const MAX_SIZE = 5 * 1024 * 1024;

const SENDERS = { partner: services.partner, driver: services.driver };
export type PaperSender = keyof typeof SENDERS;

/** Papers of a business, a driver or a car. A file is saved when it is chosen; only its name leaves the browser. */
export function useCheckPanel({ subject, papers, canSend }: CheckView, sentBy: PaperSender) {
  const papersOf = SENDERS[sentBy];
  const queryClient = useQueryClient();
  // Counts tries without all papers, so each one moves focus to the first missing one.
  const [failedSends, setFailedSends] = useState(0);
  const formRef = useFocusFirstError(failedSends);
  // The new data is loaded before the button works again.
  const reload = () => queryClient.invalidateQueries();
  const save = useMutation({
    mutationFn: ({ kind, name }: { kind: PaperView["kind"]; name: string }) => papersOf.savePaper(subject, kind, name),
    onSuccess: reload,
  });
  const send = useMutation({
    mutationFn: () => papersOf.sendForCheck(subject),
    onSuccess() {
      toast.success("Sent", { description: "We tell you here as soon as it is checked." });
      return reload();
    },
  });
  useOnLeave(() => {
    save.reset();
    send.reset();
    setFailedSends(0);
  });
  const error = send.error ?? save.error;

  return {
    formRef,
    maxSize: MAX_SIZE,
    papers: papers.map(({ kind, label, file }) => ({
      kind,
      label,
      savedNote: file && `Added: ${file.name}, ${file.time}`,
      error: failedSends > 0 && !file ? "Choose a file of up to 5 MB" : undefined,
      onFiles([chosen]: File[]) {
        if (chosen && chosen.size <= MAX_SIZE) save.mutate({ kind, name: chosen.name });
      },
    })),
    formError: error && toUserError(error).message,
    isSaving: save.isPending,
    isSending: send.isPending,
    onSend(event: FormEvent) {
      event.preventDefault();
      if (canSend) return send.mutate();
      setFailedSends((count) => count + 1);
    },
  };
}
export type CheckPanelState = ReturnType<typeof useCheckPanel>;
