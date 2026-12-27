import type { Metadata } from "next";
import { Dashboard } from "@/features/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return (
    <>
      <h1>Dashboard</h1>
      <Dashboard />
    </>
  );
}
