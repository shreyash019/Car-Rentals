import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { Problem } from "@/features/problems";

export const metadata: Metadata = { title: "Problem" };

export default function Page({ params }: PageProps<"/support/[problemId]">) {
  return (
    <>
      <h1>Problem</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ problemId }) => (
          <Problem problemId={problemId} />
        ))}
      </Suspense>
    </>
  );
}
