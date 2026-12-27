"use client";

import type { ReasonForm } from "@car-rentals/core";
import { useReasonForm } from "../hooks/use-reason-form";
import { ReasonFormView, type ReasonTexts } from "../views/reason-form-view";

type ReasonActionProps = ReasonTexts & { onSave: (form: ReasonForm) => Promise<unknown>; doneMessage: string };

export function ReasonAction({ onSave, doneMessage, ...texts }: ReasonActionProps) {
  return <ReasonFormView {...useReasonForm({ save: onSave, doneMessage })} {...texts} />;
}
