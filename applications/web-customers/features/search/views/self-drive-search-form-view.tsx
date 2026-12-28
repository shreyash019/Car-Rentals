import type { Option } from "@car-rentals/core";
import { DateTimePicker, Select } from "@car-rentals/ui";
import type { SelfDriveSearchFormState } from "../hooks/use-self-drive-search-form";
import { SearchFormFrame, WIDE_FIELD, type SearchFormLayout } from "./search-form-frame";

const ANY_CENTRE = { value: "", label: "Any centre" };

type SelfDriveSearchFormProps = SelfDriveSearchFormState & { centres?: Option[]; layout?: SearchFormLayout };

/** `centres`: leave it out when the car is already chosen. */
export function SelfDriveSearchFormView({ centres, centre, start, end, ...form }: SelfDriveSearchFormProps) {
  return (
    <SearchFormFrame {...form} fields={3} label="Self-drive search" submitLabel={centres ? "Find free cars" : "See the price"}>
      {centres && (
        <Select
          label="Centre"
          options={[ANY_CENTRE, ...centres.map(({ id, label }) => ({ value: id, label }))]}
          value={centre.value}
          onChange={(event) => centre.onChange(event.target.value)}
          className={WIDE_FIELD}
        />
      )}
      <DateTimePicker {...start} label="Pick-up" required />
      <DateTimePicker {...end} label="Return" required />
    </SearchFormFrame>
  );
}
