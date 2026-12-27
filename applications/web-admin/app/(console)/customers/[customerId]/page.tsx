import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { SubjectDetails } from "@/features/people";

export const metadata: Metadata = { title: "Customer" };

export default function Page({ params }: PageProps<"/customers/[customerId]">) {
  return (
    <>
      <h1>Customer</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ customerId }) => (
          <SubjectDetails source="customer" id={customerId} />
        ))}
      </Suspense>
    </>
  );
}
