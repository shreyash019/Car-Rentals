import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { DriverDetails } from "@/features/drivers";

export const metadata: Metadata = { title: "Driver details" };

export default function Page({ params }: PageProps<"/drivers/[driverId]">) {
  return (
    <>
      <h1>Driver details</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ driverId }) => (
          <DriverDetails driverId={driverId} />
        ))}
      </Suspense>
    </>
  );
}
