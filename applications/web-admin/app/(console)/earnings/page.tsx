import type { Metadata } from "next";
import { PlatformEarnings } from "@/features/earnings";

export const metadata: Metadata = { title: "Earnings" };

export default function Page() {
  return (
    <>
      <h1>Earnings</h1>
      <PlatformEarnings />
    </>
  );
}
