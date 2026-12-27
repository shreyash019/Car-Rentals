import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { DrivingLicence } from "@/features/documents";

export const metadata: Metadata = { title: "Your documents" };

export default function Page() {
  const skeleton = <PanelSkeleton />;
  return (
    <>
      <h1>Your documents</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <DrivingLicence />
        </RequireLogin>
      </Suspense>
    </>
  );
}
