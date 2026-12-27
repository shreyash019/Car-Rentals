import type { Metadata } from "next";
import { CarForm } from "@/features/vehicles";

export const metadata: Metadata = { title: "Add a car" };

export default function Page() {
  return (
    <>
      <h1>Add a car</h1>
      <CarForm />
    </>
  );
}
