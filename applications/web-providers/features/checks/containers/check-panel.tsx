"use client";

import type { CheckView } from "@car-rentals/core";
import { IS_DEMO } from "@car-rentals/demo-panel";
import { useCheckPanel, type PaperSender } from "../hooks/use-check-panel";
import { CheckStatusView, PaperFormView } from "../views/check-panel-view";

/** How far the check is, with the papers. Drivers send their own licence with `sentBy="driver"`. */
export function CheckPanel({ check, sentBy = "partner" }: { check: CheckView; sentBy?: PaperSender }) {
  const form = useCheckPanel(check, sentBy);
  return <CheckStatusView check={check}>{check.canEdit && <PaperFormView {...form} isDemo={IS_DEMO} />}</CheckStatusView>;
}
