import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { CentreDetails } from "@/features/settings";

export const metadata: Metadata = { title: "Centre" };

export default function Page({ params }: PageProps<"/centres/[centreId]">) {
  return (
    <>
      <h1>Centre</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ centreId }) => (
          <CentreDetails centreId={centreId} />
        ))}
      </Suspense>
    </>
  );
}
