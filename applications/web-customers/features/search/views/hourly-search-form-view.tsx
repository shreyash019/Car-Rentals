import type { Option } from "@car-rentals/core";
import { DateTimePicker, NumberInput, Select } from "@car-rentals/ui";
import type { HourlySearchFormState } from "../hooks/use-hourly-search-form";
import { PlaceField } from "./place-field";
import { SearchFormFrame } from "./search-form-frame";

type HourlySearchFormViewProps = HourlySearchFormState & { places: Option[]; lengths: Option[] };

export function HourlySearchFormView({ places, lengths, pickup, start, length, km, ...form }: HourlySearchFormViewProps) {
  return (
    <SearchFormFrame {...form} label="Hourly search" submitLabel="See hourly prices">
      <PlaceField {...pickup} label="Pickup" places={places} />
      <DateTimePicker {...start} label="Start" required />
      <Select
        label="Length"
        options={lengths.map(({ id, label }) => ({ value: id, label }))}
        value={length.value}
        onChange={(event) => length.onChange(event.target.value)}
        error={length.error}
        required
      />
      <NumberInput
        label="Expected distance (km)"
        value={km.value}
        onValueChange={km.onChange}
        min={1}
        max={10000}
        step={10}
        error={km.error}
        hint="Your best guess. The real distance is compared at the end."
        required
      />
    </SearchFormFrame>
  );
}
