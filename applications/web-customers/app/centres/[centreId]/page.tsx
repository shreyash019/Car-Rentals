import type { Metadata } from "next";
import { Suspense } from "react";
import { CentreDetails, CentreDetailsSkeleton } from "@/features/centres";

export const metadata: Metadata = { title: "Centre" };

export default function Page({ params }: PageProps<"/centres/[centreId]">) {
  return (
    <main className="page-container section stack flex-1">
      <Suspense fallback={<CentreDetailsSkeleton />}>{params.then(({ centreId }) => <CentreDetails centreId={centreId} />)}</Suspense>
    </main>
  );
}
