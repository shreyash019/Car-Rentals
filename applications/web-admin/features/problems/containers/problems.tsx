"use client";

import type { AdminProblemView } from "@car-rentals/core";
import { ListSkeleton, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { ListFrameView } from "@/features/list";
import { useProblem, useProblemActions, useProblemList } from "../hooks/use-problems";
import { ProblemCardsView, ProblemView } from "../views/problem-views";

const EMPTY = { title: "Nobody has reported a problem", description: "Messages from customers appear here." };

export function ProblemList() {
  const list = useProblemList();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load the problems" {...list} />;
  return (
    <ListFrameView label="Problems" searchHint="Customer or words" empty={EMPTY} {...list.frame}>
      <ProblemCardsView problems={list.items} />
    </ListFrameView>
  );
}

export function Problem({ problemId }: { problemId: string }) {
  const problem = useProblem(problemId);
  if (problem.status === "LOADING") return <PanelSkeleton />;
  if (problem.status === "ERROR") return <LoadError title="We couldn't load this problem" {...problem} />;
  return <ReadyProblem problem={problem.data} />;
}

function ReadyProblem({ problem }: { problem: AdminProblemView }) {
  return <ProblemView problem={problem} {...useProblemActions(problem)} />;
}
