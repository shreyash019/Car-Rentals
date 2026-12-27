import type { Metadata } from "next";
import { Pricing } from "@/features/info";

export const metadata: Metadata = { title: "Prices" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Prices</h1>
      <p className="max-w-2xl text-body-lg text-muted-foreground">What each kind of car costs.</p>
      <Pricing />
    </main>
  );
}
