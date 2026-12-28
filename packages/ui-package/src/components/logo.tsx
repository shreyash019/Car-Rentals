import type { HTMLAttributes, SVGProps } from "react";
import { BRAND } from "../lib/brand";
import { cn } from "../lib/cn";

/** A road that goes round like a C, from an open dot (pickup) to a full dot (drop). */
export function LogoMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" focusable="false" className={cn("text-link", className)} {...props}>
      <path d="M20.2 6.3A11 11 0 1 0 23.2 23.4" strokeWidth="4.4" />
      <circle cx="23.7" cy="9.2" r="3.2" strokeWidth="2.6" />
      <circle cx="23.2" cy="23.4" r="4.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export type LogoProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** "full" = mark and name (headers). "compact" = the name only from 640px. "mark" = the mark only. Default "full". */
  variant?: "full" | "compact" | "mark";
};

/** Brand logo. The name takes the text color around it, so it works on light and dark. */
export function Logo({ variant = "full", className, ...props }: LogoProps) {
  return (
    <span className={cn("flex h-8 w-fit shrink-0 items-center gap-2", className)} {...props}>
      {variant !== "mark" ? (
        <>
          <LogoMark aria-hidden="true" className="h-full w-auto" />
          <span className={cn("font-display text-h3 leading-none font-bold tracking-tight whitespace-nowrap", variant === "compact" && "max-sm:sr-only")}>{BRAND.name}</span>
        </>
      ) : (
        <LogoMark role="img" aria-label={BRAND.name} className="h-full w-auto" />
      )}
    </span>
  );
}
