import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@car-rentals/ui";
import type { HomeViewProps } from "./home-view";

const LENGTHS = ["1 hour", "4 hours", "1 day", "30 days"];

/** The whole block is clickable, with one real link for screen readers. */
function ServiceText({ href, title, children }: { href: string; title: string; children: ReactNode }) {
  return (
    <div>
      <h3>
        <Link href={href} className="inline-flex items-center gap-2 after:absolute after:inset-0">
          {title}
          <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </h3>
      <p className="mt-1 max-w-md">{children}</p>
    </div>
  );
}

export function Services({ photos }: Pick<HomeViewProps, "photos">) {
  return (
    <section aria-labelledby="services" className="page-container section flex flex-col gap-6">
      <h2 id="services">Three ways to travel</h2>
      <div className="grid gap-gutter lg:grid-cols-5">
        <div className="group relative flex flex-col gap-4 lg:col-span-3">
          <div className="relative aspect-video overflow-hidden rounded-card lg:aspect-auto lg:h-80">{photos.cab}</div>
          <ServiceText href="/cab" title="Cab">
            Go from A to B. See the full fare and how far away the car is before you choose, and pay after the ride.
          </ServiceText>
        </div>

        <div className="group tone-sky relative flex flex-col gap-6 overflow-hidden rounded-card pt-6 lg:col-span-2">
          <div className="flex flex-col gap-6 px-6">
            <ServiceText href="/hourly" title="Hourly">
              Keep a car and a driver. If you paid too much for the real time and distance, you get it back.
            </ServiceText>
            <ol aria-label="How long" className="relative flex justify-between text-caption font-medium before:absolute before:inset-x-2 before:top-1.5 before:h-0.5 before:bg-current before:opacity-30">
              {LENGTHS.map((length) => (
                <li key={length} className="relative flex flex-col items-center gap-2 first:items-start last:items-end">
                  <span aria-hidden="true" className="size-3.5 rounded-full border-[3px] border-current bg-sky" />
                  {length}
                </li>
              ))}
            </ol>
          </div>
          <div className="relative mt-auto min-h-44 flex-1">{photos.hourly}</div>
        </div>

        <div className="group relative grid items-center gap-6 overflow-hidden rounded-card bg-muted p-6 md:grid-cols-[1fr_2fr] lg:col-span-5">
          <ServiceText href="/self-drive" title="Self-drive">
            Pick a car at one of our centres and drive it yourself. Your deposit is on its own line, before you pay.
          </ServiceText>
          <div className="relative min-h-28 md:min-h-36">{photos.selfDrive}</div>
        </div>
      </div>
    </section>
  );
}
