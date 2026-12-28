"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { AccountListSkeleton } from "@/features/account";
import { useProblemList } from "../hooks/use-problems";
import { ProblemListView } from "../views/problem-list-view";

export function ProblemList() {
  const problems = useProblemList();
  if (problems.status === "LOADING") return <AccountListSkeleton />;
  if (problems.status === "ERROR") return <LoadError title="We couldn't load your problems" {...problems} />;
  return <ProblemListView problems={problems.data} />;
}
