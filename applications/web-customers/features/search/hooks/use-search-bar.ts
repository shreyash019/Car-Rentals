import { useSearchParams } from "next/navigation";
import { toChosenHours, toChosenTimes } from "./chosen-times";
import { HOURLY_MODE, SELF_DRIVE_MODE, readForm } from "./search-modes";
import { useEditSearch } from "./use-edit-search";
import { useCentreOptions, useSearchOptions } from "./use-search-options";

/** The search above the car list in words, and whether its form is open on a phone. */
export function useSelfDriveSearchBar() {
  const search = readForm(useSearchParams(), SELF_DRIVE_MODE.empty);
  const options = useCentreOptions();
  const centres = options.status === "READY" ? options.data.centres : [];
  return {
    ...useEditSearch(Object.values(search).join()),
    when: toChosenTimes(search),
    where: search.centre ? centres.find(({ id }) => id === search.centre)?.label : "Any centre",
  };
}
export type SearchBarState = ReturnType<typeof useSelfDriveSearchBar>;

/** The same for the hourly prices. */
export function useHourlySearchBar(): SearchBarState {
  const search = readForm(useSearchParams(), HOURLY_MODE.empty);
  const options = useSearchOptions();
  const places = options.status === "READY" ? options.data.places : [];
  return {
    ...useEditSearch(Object.values(search).join()),
    when: toChosenHours(search),
    where: places.find(({ id }) => id === search.pickup)?.label,
  };
}
