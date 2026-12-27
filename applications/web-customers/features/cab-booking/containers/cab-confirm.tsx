"use client";

import { FactList, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { MAP_STYLE_URL } from "@/lib/map";
import { useCabConfirm } from "../hooks/use-cab-confirm";
import { CabConfirmView, QuoteTooOldView } from "../views/cab-confirm-view";

export function CabConfirm() {
  const confirm = useCabConfirm();
  switch (confirm.status) {
    case "LOADING":
      return <PanelSkeleton panels={2} />;
    case "ERROR":
      return <LoadError title="We couldn't load this price" {...confirm} />;
    case "TOO_OLD":
      return <QuoteTooOldView newPriceHref={confirm.newPriceHref} />;
    case "READY":
      return <CabConfirmView {...confirm} mapStyleUrl={MAP_STYLE_URL} facts={<FactList facts={confirm.quote.facts} />} />;
  }
}
