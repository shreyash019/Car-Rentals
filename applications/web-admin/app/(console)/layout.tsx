import { Suspense } from "react";
import { Console, ConsoleFallback } from "@/features/console";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ConsoleFallback />}>
      <Console>{children}</Console>
    </Suspense>
  );
}
