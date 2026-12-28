import type { CheckState } from "@car-rentals/contracts";

/** The steps every check goes through, whoever it is about. */
export type CheckProgressView = {
  steps: { title: string; description?: string }[];
  /** Index of the step that is going on. The number of steps when all are done. */
  current: number;
  /** Whose turn it is, e.g. "Waiting for our team". Missing when there is nothing left to do. */
  waitingFor?: string;
};

/** How both sides are called in front of the reader. The one who reads is "you". */
export type CheckSides = { sender: string; team: string };

const STEPS = ["Sent", "Being checked", "Approved"];
const TURNS: Record<CheckState, { current: number; side?: keyof CheckSides }> = {
  DRAFT: { current: 0, side: "sender" },
  SUBMITTED: { current: 1, side: "team" },
  IN_REVIEW: { current: 1, side: "team" },
  APPROVED: { current: STEPS.length },
  // Back to the start: new papers have to be sent.
  REJECTED: { current: 0, side: "sender" },
};

/** Missing for someone who is blocked: then only the reason counts. */
export function toCheckProgress(state: CheckState, blockedReason: string | undefined, sides: CheckSides): CheckProgressView | undefined {
  if (blockedReason) return undefined;
  const { current, side } = TURNS[state];
  const waitingFor = side && `Waiting for ${sides[side]}`;
  return { steps: STEPS.map((title, i) => ({ title, description: i === current ? waitingFor : undefined })), current, waitingFor };
}
