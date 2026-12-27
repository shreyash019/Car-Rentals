import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { SubjectDetails } from "@/features/people";

export const metadata: Metadata = { title: "Check" };

export default function Page({ params }: PageProps<"/partners/verify/[requestId]">) {
  return (
    <>
      <h1>Check</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ requestId }) => (
          <SubjectDetails source="check" id={requestId} />
        ))}
      </Suspense>
    </>
  );
}
