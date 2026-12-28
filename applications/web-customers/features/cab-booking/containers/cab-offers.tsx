"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { CabSearchForm, CarTypePicker, CarTypePickerSkeleton, SearchSummarySkeleton, SearchSummaryView } from "@/features/search";
import { CITY_CENTRE, MAP_STYLE } from "@/lib/map";
import { useCabPlanner } from "../hooks/use-cab-planner";
import { CabLayoutView } from "../views/cab-layout-view";
import { CarTypesView, ChooseCarAction } from "../views/car-types-view";
import { CheckSearchView } from "../views/check-search-view";
import { RouteTextView } from "../views/route-text-view";

const FORM_ID = "cab-search";

/** The whole cab page: search, map and car types. */
export function CabOffers() {
  const planner = useCabPlanner();
  const { titleRef, isEditing, onToggleEdit, onSearch } = planner;
  const layout = { titleRef, mapStyle: MAP_STYLE, cityCentre: CITY_CENTRE };
  const form = <CabSearchForm onSearch={onSearch} />;

  switch (planner.status) {
    case "PROMPT":
    case "CHECK":
    case "ERROR":
      return (
        <CabLayoutView {...layout} title="Where to?">
          {planner.status === "CHECK" && <CheckSearchView />}
          {planner.status === "ERROR" && <LoadError title="We couldn't load the results" {...planner} />}
          {form}
        </CabLayoutView>
      );
    case "LOADING":
      return (
        <CabLayoutView {...layout} title="Choose a car type">
          <SearchSummarySkeleton />
          <CarTypePickerSkeleton />
        </CabLayoutView>
      );
    case "READY": {
      const { trip, map, offers, chosen, onChoose } = planner;
      return (
        <CabLayoutView
          {...layout}
          title={isEditing ? "Change your trip" : "Choose a car type"}
          map={map}
          action={!isEditing && chosen && <ChooseCarAction {...chosen} />}
        >
          <SearchSummaryView editLabel="Edit trip" formId={FORM_ID} isEditing={isEditing} onToggleEdit={onToggleEdit}>
            <RouteTextView {...trip} />
          </SearchSummaryView>
          {isEditing && <div id={FORM_ID}>{form}</div>}
          {!isEditing && (
            <CarTypesView distance={trip.distance} chosen={chosen} picker={<CarTypePicker offers={offers} value={chosen?.id} onChoose={onChoose} />} />
          )}
        </CabLayoutView>
      );
    }
  }
}
