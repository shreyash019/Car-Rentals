import type { Metadata } from "next";
import { PageMain } from "@/components/page-main";
import { Help } from "@/features/info";

export const metadata: Metadata = { title: "Help" };

export default function Page() {
  return (
    <PageMain title="Help" intro="Answers to common questions.">
      <Help />
    </PageMain>
  );
}
