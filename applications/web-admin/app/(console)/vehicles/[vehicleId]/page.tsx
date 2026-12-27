import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { SubjectDetails } from "@/features/people";

export const metadata: Metadata = { title: "Car" };

export default function Page({ params }: PageProps<"/vehicles/[vehicleId]">) {
  return (
    <>
      <h1>Car</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ vehicleId }) => (
          <SubjectDetails source="car" id={vehicleId} />
        ))}
      </Suspense>
    </>
  );
}
