"use client";

import type { CheckView } from "@car-rentals/core";
import { IS_DEMO } from "@car-rentals/demo-panel";
import { useCheckPanel } from "../hooks/use-check-panel";
import { CheckStatusView, PaperFormView } from "../views/check-panel-view";

/** How far the check is, with the papers. */
export function CheckPanel({ check }: { check: CheckView }) {
  const form = useCheckPanel(check);
  return <CheckStatusView check={check}>{check.canEdit && <PaperFormView {...form} isDemo={IS_DEMO} />}</CheckStatusView>;
}
