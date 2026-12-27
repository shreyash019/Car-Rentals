import type { Option } from "@car-rentals/core";
import { DateTimePicker, Select } from "@car-rentals/ui";
import type { SelfDriveSearchFormState } from "../hooks/use-self-drive-search-form";
import { SearchFormFrame } from "./search-form-frame";

/** Next to a car, the form is half as wide on large screens. Two dates side by side don't fit there. */
const NARROW = "lg:col-span-2";
const ANY_CENTRE = { value: "", label: "Any centre" };

/** `centres`: leave it out when the car is already chosen. */
export function SelfDriveSearchFormView({ centres, centre, start, end, ...form }: SelfDriveSearchFormState & { centres?: Option[] }) {
  return (
    <SearchFormFrame {...form} label="Self-drive search" submitLabel={centres ? "Find free cars" : "See the price"}>
      {centres && (
        <Select
          label="Centre"
          options={[ANY_CENTRE, ...centres.map(({ id, label }) => ({ value: id, label }))]}
          value={centre.value}
          onChange={(event) => centre.onChange(event.target.value)}
          className="sm:col-span-2"
        />
      )}
      <DateTimePicker {...start} label="Pick-up" className={centres ? undefined : NARROW} required />
      <DateTimePicker {...end} label="Return" className={centres ? undefined : NARROW} required />
    </SearchFormFrame>
  );
}
