import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon, Card, CardMedia, CheckIcon, cn } from "@car-rentals/ui";
import type { ServiceMode } from "../hooks/use-starting-price";
import { HomeSection } from "./home-section";
import { ServiceTable } from "./service-table";

const SERVICES: { mode: ServiceMode; title: string; href: string; tone: string; text: string; points: string[] }[] = [
  {
    mode: "cab",
    title: "Cab",
    href: "/cab",
    tone: "bg-sky",
    text: "Go from A to B with a driver, right now.",
    points: ["The fare you see is the fare you pay", "Follow the car on the map", "Pay after the ride"],
  },
  {
    mode: "hourly",
    title: "Hourly",
    href: "/hourly",
    tone: "bg-deep-subtle",
    text: "Keep a car and a driver, from 1 hour to 30 days.",
    points: ["The car and the driver stay with you", "Money back if you use less than you paid for", "Ask for more time during the trip"],
  },
  {
    mode: "selfDrive",
    title: "Self-drive",
    href: "/self-drive",
    tone: "bg-warning-subtle",
    text: "Pick a car at one of our centres and drive it yourself.",
    points: ["You choose the exact car", "The deposit is on its own line", "Staff hand it over at the centre"],
  },
];

type ServicesProps = {
  /** Each one fills its box. */
  photos: Record<ServiceMode, ReactNode>;
  prices: Record<ServiceMode, ReactNode>;
};

export function Services({ photos, prices }: ServicesProps) {
  return (
    <HomeSection id="services" title="Three ways to travel" intro="Somebody drives you, or you drive yourself.">
      <div className="flex flex-col gap-8 lg:gap-12">
        <ul className="grid gap-gutter lg:grid-cols-3">
          {SERVICES.map(({ mode, title, href, tone, text, points }) => (
            <Card key={mode} as="li" interactive className="fx-car-roll group">
              <CardMedia className={cn("relative h-44", tone)}>{photos[mode]}</CardMedia>
              <div>
                <h3 className="text-h2">
                  <Link href={href} className="inline-flex items-center gap-2 after:absolute after:inset-0">
                    {title}
                    <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </h3>
                <p className="mt-1">{text}</p>
              </div>
              <ul className="flex flex-col gap-2">
                {points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <CheckIcon className="mt-1 text-success-subtle-foreground" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-auto border-t border-border pt-4">{prices[mode]}</div>
            </Card>
          ))}
        </ul>
        <ServiceTable />
      </div>
    </HomeSection>
  );
}
