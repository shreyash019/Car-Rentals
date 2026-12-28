import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { Pricing } from "@/features/info";

export const metadata: Metadata = { title: "Prices" };

export default function Page() {
  return (
    <PageMain title="Prices" intro="What each kind of car costs.">
      <Pricing />
    </PageMain>
  );
}
