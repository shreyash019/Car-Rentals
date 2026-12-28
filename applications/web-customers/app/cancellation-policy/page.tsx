import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { CancellationPolicy } from "@/features/info";

export const metadata: Metadata = { title: "Cancellation policy" };

export default function Page() {
  return (
    <PageMain>
      <CancellationPolicy />
    </PageMain>
  );
}
