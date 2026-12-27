import type { Metadata } from "next";
import { Offers } from "@/features/info";

export const metadata: Metadata = { title: "Offers" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Offers</h1>
      <Offers />
    </main>
  );
}
