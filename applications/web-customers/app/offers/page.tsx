import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { Offers } from "@/features/info";

export const metadata: Metadata = { title: "Offers" };

export default function Page() {
  return (
    <PageMain title="Offers">
      <Offers />
    </PageMain>
  );
}
