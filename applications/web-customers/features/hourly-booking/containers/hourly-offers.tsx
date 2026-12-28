"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { ActionBox, ActionLayout, ActionLayoutSkeleton } from "@/components/action-box";
import { CarTypePicker, CarTypePickerSkeleton, SearchStatus } from "@/features/search";
import { useHourlyOffers } from "../hooks/use-hourly-offers";
import { BookHourlyAction, EstimateView, HourlyTypesView, NoCarFreeView, ProblemView } from "../views/hourly-offers-view";

export function HourlyOffers() {
  const results = useHourlyOffers();
  if (results.status === "ERROR") return <LoadError title="We couldn't load the results" {...results} />;
  if (results.status === "LOADING") {
    return (
      <ActionLayoutSkeleton>
        <CarTypePickerSkeleton />
      </ActionLayoutSkeleton>
    );
  }
  if (results.status !== "READY") {
    return <SearchStatus {...results} prompt="Choose a pickup and a start time to see prices." skeleton={null} />;
  }
  const { search, offers, chosen, onChoose, ...booking } = results;
  if (!chosen) {
    return (
      <HourlyTypesView {...search}>
        {booking.problem && <ProblemView problem={booking.problem} />}
        <NoCarFreeView />
      </HourlyTypesView>
    );
  }
  return (
    <ActionLayout
      box={
        <ActionBox title={`Estimate for ${chosen.title}`} action={<BookHourlyAction {...booking} title={chosen.title} />}>
          <EstimateView price={chosen.price} />
        </ActionBox>
      }
    >
      <HourlyTypesView {...search}>
        <CarTypePicker offers={offers} value={chosen.id} onChoose={onChoose} disabled={booking.isBusy} />
      </HourlyTypesView>
    </ActionLayout>
  );
}
