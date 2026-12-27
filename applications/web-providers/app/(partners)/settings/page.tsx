import type { Metadata } from "next";
import { Settings } from "@/features/business";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <h1>Settings</h1>
      <Settings />
    </>
  );
}
