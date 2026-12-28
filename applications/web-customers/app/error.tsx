"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@car-rentals/ui";

/** For errors nobody expected. The header and the footer stay. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="page-container section stack flex-1 items-center justify-center text-center">
      <h1 className="text-h2">Something went wrong</h1>
      <p className="max-w-md text-muted-foreground">This page has a problem. Your bookings are safe. Please try again.</p>
      <div className="flex flex-wrap justify-center gap-4">
        <Button onClick={retry}>Try again</Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
