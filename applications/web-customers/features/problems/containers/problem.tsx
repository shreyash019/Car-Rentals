"use client";

import type { SupportRequestView } from "@car-rentals/core";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useProblem, useProblemActions } from "../hooks/use-problems";
import { ProblemView } from "../views/problem-view";

export function Problem({ problemId }: { problemId: string }) {
  const problem = useProblem(problemId);
  if (problem.status === "LOADING") return <PanelSkeleton />;
  if (problem.status === "ERROR") return <LoadError title="We couldn't load this problem" {...problem} />;
  return <ReadyProblem problem={problem.data} />;
}

function ReadyProblem({ problem }: { problem: SupportRequestView }) {
  return <ProblemView problem={problem} {...useProblemActions(problem)} />;
}
