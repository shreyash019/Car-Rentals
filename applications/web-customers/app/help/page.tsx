import type { Metadata } from "next";
import { Help } from "@/features/info";

export const metadata: Metadata = { title: "Help" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Help</h1>
      <p className="max-w-2xl text-body-lg text-muted-foreground">Answers to common questions.</p>
      <Help />
    </main>
  );
}
