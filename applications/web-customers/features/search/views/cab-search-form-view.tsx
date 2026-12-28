import type { Option } from "@car-rentals/core";
import { cn } from "@car-rentals/ui";
import type { CabSearchFormState } from "../hooks/use-cab-search-form";
import { PlaceField } from "./place-field";
import { RouteStop } from "./route-stop";
import { SearchFormFrame, WIDE_FIELD } from "./search-form-frame";

export function CabSearchFormView({ places, pickup, drop, ...form }: CabSearchFormState & { places: Option[] }) {
  return (
    <SearchFormFrame {...form} label="Cab search" submitLabel="See cab prices">
      <div className={cn("flex flex-col gap-4", WIDE_FIELD)}>
        <RouteStop kind="pickup">
          <PlaceField {...pickup} label="Pickup" places={places} />
        </RouteStop>
        <RouteStop kind="drop">
          <PlaceField {...drop} label="Drop" places={places} />
        </RouteStop>
      </div>
    </SearchFormFrame>
  );
}
