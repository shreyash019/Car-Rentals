import type { Metadata } from "next";
import { DriverForm } from "@/features/drivers";

export const metadata: Metadata = { title: "Add a driver" };

export default function Page() {
  return (
    <>
      <h1>Add a driver</h1>
      <DriverForm />
    </>
  );
}
