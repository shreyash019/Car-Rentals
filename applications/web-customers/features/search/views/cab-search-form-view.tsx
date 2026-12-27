import type { Option } from "@car-rentals/core";
import type { CabSearchFormState } from "../hooks/use-cab-search-form";
import { PlaceField } from "./place-field";
import { SearchFormFrame } from "./search-form-frame";

export function CabSearchFormView({ places, pickup, drop, ...form }: CabSearchFormState & { places: Option[] }) {
  return (
    <SearchFormFrame {...form} label="Cab search" submitLabel="See cab prices">
      <PlaceField {...pickup} label="Pickup" places={places} />
      <PlaceField {...drop} label="Drop" places={places} />
    </SearchFormFrame>
  );
}
