"use client";

import { useReportProblem } from "../hooks/use-report-problem";
import { ReportProblemView } from "../views/report-problem-view";

export function ReportProblem() {
  return <ReportProblemView {...useReportProblem()} />;
}
