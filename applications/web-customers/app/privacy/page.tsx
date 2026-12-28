import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { PrivacyPolicy } from "@/features/info";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <PageMain>
      <PrivacyPolicy />
    </PageMain>
  );
}
