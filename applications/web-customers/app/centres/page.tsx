import type { Metadata } from "next";
import { CentreList } from "@/features/centres";

export const metadata: Metadata = { title: "Centres" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Our centres</h1>
      <p className="max-w-2xl text-muted-foreground">Collect and return your self-drive car here. The map is a simple drawing, not to scale.</p>
      <CentreList />
    </main>
  );
}
