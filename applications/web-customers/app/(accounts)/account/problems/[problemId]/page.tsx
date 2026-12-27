import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { Problem } from "@/features/problems";

export const metadata: Metadata = { title: "Your problem" };

export default function Page({ params }: PageProps<"/account/problems/[problemId]">) {
  const skeleton = <PanelSkeleton />;
  return (
    <>
      <h1>Your problem</h1>
      <Suspense fallback={skeleton}>
        {params.then(({ problemId }) => (
          <RequireLogin skeleton={skeleton}>
            <Problem problemId={problemId} />
          </RequireLogin>
        ))}
      </Suspense>
    </>
  );
}
