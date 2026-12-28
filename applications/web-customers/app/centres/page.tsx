import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { CentreList } from "@/features/centres";

export const metadata: Metadata = { title: "Centres" };

export default function Page() {
  return (
    <PageMain title="Our centres" intro="Collect and return your self-drive car here.">
      <CentreList />
    </PageMain>
  );
}
