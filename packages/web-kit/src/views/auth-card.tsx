import type { ReactNode } from "react";
import { Alert, Skeleton } from "@car-rentals/ui";

type AuthCardProps = {
  title: string;
  /** Default "h1". Use "h2" when the page has another main heading. */
  titleAs?: "h1" | "h2";
  intro?: ReactNode;
  /** Help for people who try the demo. */
  demoNote?: ReactNode;
  children: ReactNode;
  /** Links under the form. */
  footer?: ReactNode;
};

/** Frame for login, sign-up and the other account forms. */
export function AuthCard({ title, titleAs: Title = "h1", intro, demoNote, children, footer }: AuthCardProps) {
  return (
    <div className="fx-glow-border mx-auto flex w-full max-w-lg flex-col gap-6 rounded-card bg-background p-4 text-foreground sm:p-8">
      <div className="flex flex-col gap-2 text-center">
        <Title className="fx-text-3d">{title}</Title>
        {intro && <p className="text-muted-foreground">{intro}</p>}
      </div>
      {demoNote && <Alert title="This is a demo">{demoNote}</Alert>}
      {children}
      {footer && <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-small *:py-1">{footer}</div>}
    </div>
  );
}

/** `fields`: how many fields the form has. */
export function AuthCardSkeleton({ fields }: { fields: number }) {
  return (
    <div role="status" className="mx-auto flex w-full max-w-lg flex-col gap-6 rounded-card border border-border p-4 sm:p-8">
      <span className="sr-only">Loading…</span>
      <Skeleton className="mx-auto h-10 w-40" />
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="w-24" />
          <Skeleton className="h-10" />
        </div>
      ))}
      <Skeleton className="h-10" />
    </div>
  );
}
