import type { Option } from "@car-rentals/core";
import { DateTimePicker, Select } from "@car-rentals/ui";
import type { SelfDriveSearchFormState } from "../hooks/use-self-drive-search-form";
import { SearchFormFrame } from "./search-form-frame";

const ANY_CENTRE = { value: "", label: "Any centre" };

export function SelfDriveSearchFormView({ centres, centre, start, end, ...form }: SelfDriveSearchFormState & { centres: Option[] }) {
  return (
    <SearchFormFrame {...form} label="Self-drive search" submitLabel="Find free cars">
      <Select
        label="Centre"
        options={[ANY_CENTRE, ...centres.map(({ id, label }) => ({ value: id, label }))]}
        value={centre.value}
        onChange={(event) => centre.onChange(event.target.value)}
        className="sm:col-span-2"
      />
      <DateTimePicker {...start} label="Pick-up" required />
      <DateTimePicker {...end} label="Return" required />
    </SearchFormFrame>
  );
}
