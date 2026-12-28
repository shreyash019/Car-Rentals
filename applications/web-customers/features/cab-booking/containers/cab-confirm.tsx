"use client";

import { FactList, LoadError } from "@car-rentals/web-kit/views";
import { PanelContentSkeleton } from "@/components/map-page";
import { CITY_CENTRE, MAP_STYLE } from "@/lib/map";
import { useCabConfirm } from "../hooks/use-cab-confirm";
import { BookAction, CabConfirmView, QuoteTooOldView } from "../views/cab-confirm-view";
import { CabLayoutView } from "../views/cab-layout-view";

export function CabConfirm() {
  const confirm = useCabConfirm();
  const layout = { title: "Confirm your cab", mapStyle: MAP_STYLE, cityCentre: CITY_CENTRE };
  switch (confirm.status) {
    case "LOADING":
      return (
        <CabLayoutView {...layout}>
          <PanelContentSkeleton />
        </CabLayoutView>
      );
    case "ERROR":
      return (
        <CabLayoutView {...layout}>
          <LoadError title="We couldn't load this price" {...confirm} />
        </CabLayoutView>
      );
    case "TOO_OLD":
      return (
        <CabLayoutView {...layout}>
          <QuoteTooOldView newPriceHref={confirm.newPriceHref} />
        </CabLayoutView>
      );
    case "READY": {
      const { quote, error, ...action } = confirm;
      return (
        <CabLayoutView {...layout} map={quote.map} action={<BookAction {...action} title={quote.title} />}>
          <CabConfirmView quote={quote} error={error} facts={<FactList facts={quote.facts} />} />
        </CabLayoutView>
      );
    }
  }
}
