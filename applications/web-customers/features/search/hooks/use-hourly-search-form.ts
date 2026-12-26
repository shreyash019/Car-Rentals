import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { hourlySearchSchema } from "@car-rentals/core";
import type { CalendarDateTime } from "@car-rentals/ui";
import { useFocusFirstError } from "@/lib/use-focus-first-error";
import { TOO_EARLY, fromPickerTime, toPickerTime } from "./picker-time";
import { HOURLY_MODE, readForm, toSearchHref } from "./search-modes";
import { earliestStartOf, useSearchOptions } from "./use-search-options";

export function useHourlySearchForm() {
  const router = useRouter();
  const options = useSearchOptions();
  const earliestStart = earliestStartOf(options);
  const { control, setValue, setError, handleSubmit, formState } = useForm({
    resolver: zodResolver(hourlySearchSchema),
    values: readForm(useSearchParams(), HOURLY_MODE.empty),
  });
  const { errors, isSubmitted, submitCount } = formState;
  const [pickup, start, minutes, km] = useWatch({ control, name: ["pickup", "start", "minutes", "km"] });
  const change = (name: "pickup" | "start" | "minutes" | "km", value: string) =>
    setValue(name, value, { shouldValidate: isSubmitted });

  return {
    options,
    formRef: useFocusFirstError(submitCount),
    pickup: { value: pickup, error: errors.pickup?.message, onChange: (id: string) => change("pickup", id) },
    start: {
      value: toPickerTime(start),
      minValue: toPickerTime(earliestStart) ?? undefined,
      error: errors.start?.message,
      onChange: (value: CalendarDateTime | null) => change("start", fromPickerTime(value)),
    },
    length: { value: minutes, error: errors.minutes?.message, onChange: (value: string) => change("minutes", value) },
    km: {
      value: /^\d+$/.test(km) ? Number(km) : null,
      error: errors.km?.message,
      onChange: (value: number | null) => change("km", value === null ? "" : String(value)),
    },
    onSubmit: handleSubmit((search) => {
      if (search.start < earliestStart) setError("start", { message: TOO_EARLY });
      else router.push(toSearchHref(HOURLY_MODE.path, search));
    }),
  };
}
export type HourlySearchFormState = Omit<ReturnType<typeof useHourlySearchForm>, "options">;
