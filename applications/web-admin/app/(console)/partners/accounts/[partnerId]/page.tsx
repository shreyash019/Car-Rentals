import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { SubjectDetails } from "@/features/people";

export const metadata: Metadata = { title: "Partner" };

export default function Page({ params }: PageProps<"/partners/accounts/[partnerId]">) {
  return (
    <>
      <h1>Partner</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ partnerId }) => (
          <SubjectDetails source="partner" id={partnerId} />
        ))}
      </Suspense>
    </>
  );
}
