import { Suspense } from "react";
import { ConsoleFallback, OpenConsole } from "@/features/console";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ConsoleFallback />}>
      <OpenConsole>{children}</OpenConsole>
    </Suspense>
  );
}
