import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { Terms } from "@/features/info";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Page() {
  return (
    <PageMain>
      <Terms />
    </PageMain>
  );
}
