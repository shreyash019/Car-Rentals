import type { ReactNode } from "react";
import Link from "next/link";
import { BRAND, Card } from "@car-rentals/ui";

const MODES = [
  { href: "/cab", title: "Cab", body: "Go from A to B. See the fare and how far away the car is before you choose." },
  { href: "/hourly", title: "Hourly", body: "Keep a car and a driver, from one hour to many days." },
  { href: "/self-drive", title: "Self-drive", body: "Pick a car at one of our centres and drive it yourself." },
];

const REASONS = [
  { title: "Clear prices", body: "You see every part of the price, with taxes on their own line, before you pay." },
  { title: "Checked partners", body: "We check a partner's papers before their cars appear here." },
  { title: "Fair estimates", body: "Hourly trips use your real time and distance at the end. If you paid too much, you get it back." },
];

export function HomeView({ search }: { search: ReactNode }) {
  return (
    <>
      <section className="fx-bg-aurora">
        <div className="page-container section stack items-start">
          <h1 className="max-w-3xl">
            <span className="fx-text-gradient fx-grad-brand">{BRAND.tagline}</span>
          </h1>
          <p className="max-w-2xl text-body-lg text-muted-foreground">
            Take a cab, book a car with a driver by the hour, or drive yourself.
          </p>
          {search}
        </div>
      </section>

      <section className="page-container section stack">
        <h2>Three ways to travel</h2>
        <div className="auto-grid [--auto-grid-min:20rem]">
          {MODES.map(({ href, title, body }) => (
            <Card key={href} interactive className="gap-2">
              <h3>
                <Link href={href} className="after:absolute after:inset-0">
                  {title}
                </Link>
              </h3>
              <p className="text-muted-foreground">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="page-container section stack pt-0">
        <h2>Why book with {BRAND.name}</h2>
        <div className="auto-grid [--auto-grid-min:20rem]">
          {REASONS.map(({ title, body }) => (
            <Card key={title} variant="outline" className="gap-2">
              <h3>{title}</h3>
              <p className="text-muted-foreground">{body}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
