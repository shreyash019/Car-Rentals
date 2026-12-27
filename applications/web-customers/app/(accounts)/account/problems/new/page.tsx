import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { ReportProblem } from "@/features/problems";

export const metadata: Metadata = { title: "Report a problem" };

export default function Page() {
  const skeleton = <PanelSkeleton />;
  return (
    <>
      <h1>Report a problem</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <ReportProblem />
        </RequireLogin>
      </Suspense>
    </>
  );
}
