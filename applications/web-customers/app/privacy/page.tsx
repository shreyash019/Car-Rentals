import type { Metadata } from "next";
import { PrivacyPolicy } from "@/features/info";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <PrivacyPolicy />
    </main>
  );
}
