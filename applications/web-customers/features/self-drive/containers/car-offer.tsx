"use client";

import { Price } from "@car-rentals/ui";
import { LoadError } from "@car-rentals/web-kit/views";
import { ActionBox } from "@/components/action-box";
import { SearchSummaryView, SelfDriveSearchForm } from "@/features/search";
import { useCarOffer } from "../hooks/use-car-offer";
import {
  BookCarAction,
  CarOfferSkeleton,
  CarOfferView,
  CentreClosedView,
  CheckTimesView,
  NotFreeView,
  TimesNeededView,
} from "../views/car-offer-view";

const FORM_ID = "car-times";

/** Booking box: times, price and the button. The form closes when there is a price. */
export function CarOffer({ vehicleId, dailyRate }: { vehicleId: string; dailyRate: number }) {
  const { onSearch, ...offer } = useCarOffer(vehicleId);
  const { summaryRef, isEditing, onToggleEdit, when } = offer;
  const box = { title: "Book this car", aside: <Price amount={dailyRate} period="/day" /> };
  const form = (
    <div id={FORM_ID}>
      <SelfDriveSearchForm vehicleId={vehicleId} onSearch={onSearch} />
    </div>
  );
  const summary = when && (
    <SearchSummaryView summaryRef={summaryRef} editLabel="Edit times" formId={FORM_ID} isEditing={isEditing} onToggleEdit={onToggleEdit}>
      {when}
    </SearchSummaryView>
  );

  switch (offer.status) {
    case "LOADING":
      return (
        <ActionBox {...box}>
          {summary}
          <CarOfferSkeleton />
        </ActionBox>
      );
    case "READY":
      return (
        <ActionBox {...box} action={!isEditing && !offer.licence && <BookCarAction {...offer} />}>
          {summary}
          {isEditing ? form : <CarOfferView {...offer} />}
        </ActionBox>
      );
    default:
      return (
        <ActionBox {...box}>
          {offer.status === "PROMPT" && <TimesNeededView />}
          {offer.status === "CHECK" && <CheckTimesView />}
          {offer.status === "ERROR" && <OfferError {...offer} />}
          {form}
        </ActionBox>
      );
  }
}

type OfferErrorProps = Omit<Parameters<typeof LoadError>[0], "title"> & { code: string };

function OfferError({ code, ...error }: OfferErrorProps) {
  if (code === "VEHICLE_UNAVAILABLE") return <NotFreeView />;
  if (code === "CENTRE_CLOSED") return <CentreClosedView />;
  return <LoadError title="We couldn't load the price" {...error} />;
}
