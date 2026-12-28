import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { cabSearchSchema } from "@car-rentals/core";
import { useFocusFirstError, toSearchHref } from "@car-rentals/web-kit";
import { CAB_MODE, readForm } from "./search-modes";
import { useSearchOptions } from "./use-search-options";

export function useCabSearchForm(onSearch?: () => void) {
  const router = useRouter();
  const options = useSearchOptions();
  const { control, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(cabSearchSchema),
    values: readForm(useSearchParams(), CAB_MODE.empty),
  });
  const { errors, isSubmitted, submitCount } = formState;
  const [pickup, drop] = useWatch({ control, name: ["pickup", "drop"] });

  return {
    options,
    formRef: useFocusFirstError(submitCount),
    pickup: {
      value: pickup,
      error: errors.pickup?.message,
      onChange: (id: string) => setValue("pickup", id, { shouldValidate: isSubmitted }),
    },
    drop: {
      value: drop,
      error: errors.drop?.message,
      onChange: (id: string) => setValue("drop", id, { shouldValidate: isSubmitted }),
    },
    onSubmit: handleSubmit((search) => {
      router.push(toSearchHref(CAB_MODE.path, search));
      onSearch?.();
    }),
  };
}
export type CabSearchFormState = Omit<ReturnType<typeof useCabSearchForm>, "options">;
