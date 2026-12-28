import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionSkeleton } from "@/components/section-skeleton";
import { RequireLogin } from "@/features/auth";
import { ReportProblem } from "@/features/problems";

export const metadata: Metadata = { title: "Report a problem" };

export default function Page() {
  const skeleton = <SectionSkeleton />;
  return (
    <>
      <h1 className="text-h2">Report a problem</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <ReportProblem />
        </RequireLogin>
      </Suspense>
    </>
  );
}
