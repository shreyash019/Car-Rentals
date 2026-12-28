import type { CheckProgressView } from "@car-rentals/core";
import { Stepper } from "@car-rentals/ui";

/** Sent, being checked, approved, and whose turn it is. Nothing while someone is blocked. */
export function CheckStepsView({ progress }: { progress?: CheckProgressView }) {
  if (!progress) return null;
  return <Stepper steps={progress.steps} current={progress.current} />;
}
