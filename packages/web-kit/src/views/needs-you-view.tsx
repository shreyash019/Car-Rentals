import type { ReactNode } from "react";
import Link from "next/link";
import { Alert, buttonVariants } from "@car-rentals/ui";

export type NeedsYouItem = {
  id: string;
  tone: "info" | "warning" | "danger";
  title: string;
  message: string;
  link: { href: string; label: string };
};

type NeedsYouViewProps = {
  items: NeedsYouItem[];
  /** Shown when nothing waits. */
  nothing?: string;
  /** Goes first, e.g. a trip request that needs an answer now. */
  children?: ReactNode;
};

/** What waits for the reader, at the top of the first page of every role. Each entry has one button. */
export function NeedsYouView({ items, nothing = "Nothing needs you right now.", children }: NeedsYouViewProps) {
  return (
    <section aria-labelledby="needs-you" className="flex flex-col gap-4">
      <h2 id="needs-you">Needs you</h2>
      {children}
      {items.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {items.map(({ id, tone, title, message, link }) => (
            <li key={id}>
              <Alert
                // These are there from the start, so they don't have to interrupt a screen reader.
                role="group"
                tone={tone}
                title={title}
                action={
                  <Link href={link.href} className={buttonVariants({ size: "sm", variant: "outline" })}>
                    {link.label}
                  </Link>
                }
              >
                {message}
              </Alert>
            </li>
          ))}
        </ul>
      ) : (
        !children && <p className="text-muted-foreground">{nothing}</p>
      )}
    </section>
  );
}
