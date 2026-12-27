import { Suspense } from "react";
import { DriverConsole, DriverConsoleFallback } from "@/features/console";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<DriverConsoleFallback />}>
      <DriverConsole>{children}</DriverConsole>
    </Suspense>
  );
}
