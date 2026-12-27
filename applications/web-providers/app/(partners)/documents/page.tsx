import type { Metadata } from "next";
import { Documents } from "@/features/business";

export const metadata: Metadata = { title: "Papers" };

export default function Page() {
  return (
    <>
      <h1>Papers</h1>
      <Documents />
    </>
  );
}
