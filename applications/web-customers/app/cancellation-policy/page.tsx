import type { Metadata } from "next";
import { CancellationPolicy } from "@/features/info";

export const metadata: Metadata = { title: "Cancellation policy" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <CancellationPolicy />
    </main>
  );
}
