import type { Metadata } from "next";
import { Roles } from "@/features/roles";

export const metadata: Metadata = { title: "Who does what" };

export default function Page() {
  return (
    <>
      <h1>Who does what</h1>
      <Roles />
    </>
  );
}
