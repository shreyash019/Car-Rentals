import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionSkeleton } from "@/components/section-skeleton";
import { RequireLogin } from "@/features/auth";
import { DrivingLicence } from "@/features/documents";

export const metadata: Metadata = { title: "Your documents" };

export default function Page() {
  const skeleton = <SectionSkeleton />;
  return (
    <>
      <h1 className="text-h2">Your documents</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <DrivingLicence />
        </RequireLogin>
      </Suspense>
    </>
  );
}
