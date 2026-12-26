import type { Option } from "@car-rentals/core";
import { Combobox } from "@car-rentals/ui";

type PlaceFieldProps = {
  label: string;
  places: Option[];
  value: string;
  error?: string;
  onChange: (id: string) => void;
};

export function PlaceField({ label, places, value, error, onChange }: PlaceFieldProps) {
  return (
    <Combobox
      label={label}
      items={places}
      placeholder="Type or choose a place"
      emptyMessage="No place with this name"
      menuTrigger="focus"
      selectedKey={value || null}
      onSelectionChange={(key) => onChange(key === null ? "" : `${key}`)}
      error={error}
      isRequired
    />
  );
}
