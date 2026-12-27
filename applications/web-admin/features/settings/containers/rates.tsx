"use client";

import type { RatesForm } from "@car-rentals/core";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useRates, useRatesForm } from "../hooks/use-rates";
import { RatesView } from "../views/rates-view";

export function Rates() {
  const rates = useRates();
  if (rates.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (rates.status === "ERROR") return <LoadError title="We couldn't load the prices" {...rates} />;
  return <ReadyRates rates={rates.data} />;
}

function ReadyRates({ rates }: { rates: RatesForm }) {
  return <RatesView {...useRatesForm(rates)} />;
}
