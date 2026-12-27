import type { Metadata } from "next";
import { Terms } from "@/features/info";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <Terms />
    </main>
  );
}
