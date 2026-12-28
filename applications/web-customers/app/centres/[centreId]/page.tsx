import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/page-main";
import { CentreDetails, CentreDetailsSkeleton } from "@/features/centres";

export const metadata: Metadata = { title: "Centre" };

export default function Page({ params }: PageProps<"/centres/[centreId]">) {
  return (
    <PageMain>
      <Suspense fallback={<CentreDetailsSkeleton />}>{params.then(({ centreId }) => <CentreDetails centreId={centreId} />)}</Suspense>
    </PageMain>
  );
}
