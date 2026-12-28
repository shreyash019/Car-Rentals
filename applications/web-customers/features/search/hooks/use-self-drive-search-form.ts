import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { selfDriveSearchSchema } from "@car-rentals/core";
import type { CalendarDateTime } from "@car-rentals/ui";
import { useFocusFirstError, toSearchHref } from "@car-rentals/web-kit";
import { TOO_EARLY, fromPickerTime, toPickerTime } from "./picker-time";
import { NO_FILTERS, SELF_DRIVE_MODE, readForm, toCarPath } from "./search-modes";
import { earliestStartOf, useCentreOptions } from "./use-search-options";

/** With a car, the search stays on the page of that car. `onSearch` runs after a complete search was sent. */
export function useSelfDriveSearchForm(vehicleId?: string, onSearch?: () => void) {
  const router = useRouter();
  const params = useSearchParams();
  const options = useCentreOptions();
  const earliestStart = earliestStartOf(options);
  const { control, setValue, setError, handleSubmit, formState } = useForm({
    resolver: zodResolver(selfDriveSearchSchema),
    values: readForm(params, SELF_DRIVE_MODE.empty),
  });
  const { errors, isSubmitted, submitCount } = formState;
  const [centre, start, end] = useWatch({ control, name: ["centre", "start", "end"] });
  const change = (name: "centre" | "start" | "end", value: string) => setValue(name, value, { shouldValidate: isSubmitted });

  return {
    options,
    formRef: useFocusFirstError(submitCount),
    centre: { value: centre, onChange: (id: string) => change("centre", id) },
    start: {
      value: toPickerTime(start),
      minValue: toPickerTime(earliestStart) ?? undefined,
      error: errors.start?.message,
      onChange: (value: CalendarDateTime | null) => change("start", fromPickerTime(value)),
    },
    end: {
      value: toPickerTime(end),
      minValue: toPickerTime(start) ?? toPickerTime(earliestStart) ?? undefined,
      error: errors.end?.message,
      onChange: (value: CalendarDateTime | null) => change("end", fromPickerTime(value)),
    },
    onSubmit: handleSubmit((search) => {
      if (search.start < earliestStart) return setError("start", { message: TOO_EARLY });
      if (vehicleId) router.push(toSearchHref(toCarPath(vehicleId), { start: search.start, end: search.end }), { scroll: false });
      else router.push(toSearchHref(SELF_DRIVE_MODE.path, { ...search, ...readForm(params, NO_FILTERS) }));
      onSearch?.();
    }),
  };
}
export type SelfDriveSearchFormState = Omit<ReturnType<typeof useSelfDriveSearchForm>, "options">;
