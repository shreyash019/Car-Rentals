import type { ReactNode } from "react";
import Link from "next/link";
import type { OfferCardView } from "@car-rentals/core";
import { Badge, Card, Skeleton } from "@car-rentals/ui";
import { HomeSection } from "./home-section";

const GRID = "grid gap-gutter md:grid-cols-3";

export function OffersSection({ children }: { children: ReactNode }) {
  return (
    <HomeSection
      id="offers"
      title="Offers"
      intro={
        <>
          These are samples, so the codes can&apos;t be used yet.{" "}
          <Link href="/offers" className="link">
            See all offers
          </Link>
        </>
      }
    >
      {children}
    </HomeSection>
  );
}

export function HomeOffersView({ offers }: { offers: OfferCardView[] }) {
  return (
    <ul className={GRID}>
      {offers.map(({ id, code, title, modeLabel, details }) => (
        <Card key={id} as="li" tone="highlight" className="items-start gap-2">
          <Badge tone="highlight" className="bg-surface">
            {modeLabel}
          </Badge>
          <h3 className="text-h2">{title}</h3>
          <p>{details}</p>
          <p className="mt-auto text-small">
            Code: <strong>{code}</strong>
          </p>
        </Card>
      ))}
    </ul>
  );
}

export function HomeOffersSkeleton() {
  return (
    <div role="status" className={GRID}>
      <span className="sr-only">Loading…</span>
      {["a", "b", "c"].map((id) => (
        <Skeleton key={id} className="h-52 rounded-card" />
      ))}
    </div>
  );
}
