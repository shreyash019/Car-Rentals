import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { safeNext, useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { useSession } from "@/features/auth";
import { services } from "@/lib/services";
import { licenceKey, useLicence } from "./use-licence";

const MAX_SIZE = 5 * 1024 * 1024;

/** Only the name of the file is used. Its content never leaves the browser. */
export function useLicenceForm() {
  const queryClient = useQueryClient();
  const { user } = useSession();
  const licence = useLicence();
  const next = safeNext(useSearchParams().get("next"));
  const [fileName, setFileName] = useState("");
  // Counts sends without a file, so each one moves focus to the field.
  const [failedSends, setFailedSends] = useState(0);
  const [isMissing, setIsMissing] = useState(false);
  const send = useMutation({
    mutationFn: (name: string) => services.licence.submit(name),
    onSuccess(saved) {
      setFileName("");
      queryClient.setQueryData(licenceKey(user?.id), saved);
      void queryClient.invalidateQueries();
    },
  });
  useOnLeave(send.reset);

  return {
    licence,
    /** The page someone came from, such as a car. */
    nextHref: next === "/" ? undefined : next,
    form: {
      formRef: useFocusFirstError(failedSends),
      maxSize: MAX_SIZE,
      fileError: isMissing ? "Choose a file of up to 5 MB" : undefined,
      error: send.error && toUserError(send.error).message,
      isBusy: send.isPending,
      onFiles([file]: File[]) {
        setFileName(file && file.size <= MAX_SIZE ? file.name : "");
        setIsMissing(false);
      },
      onSubmit(event: FormEvent) {
        event.preventDefault();
        if (fileName) return send.mutate(fileName);
        setIsMissing(true);
        setFailedSends((count) => count + 1);
      },
    },
  };
}
export type LicenceFormState = ReturnType<typeof useLicenceForm>["form"];
