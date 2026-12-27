import type { OfferCardView } from "@car-rentals/core";
import { Alert, Badge, Card, EmptyState } from "@car-rentals/ui";

export function OffersView({ offers }: { offers: OfferCardView[] }) {
  if (offers.length === 0) return <EmptyState title="There are no offers right now" description="Please come back later." />;
  return (
    <>
      <Alert title="These are samples" className="max-w-3xl">
        The codes can&apos;t be used yet. They only show how offers will look.
      </Alert>
      <ul className="auto-grid">
        {offers.map(({ id, code, title, modeLabel, details }) => (
          <Card key={id} as="li" className="items-start gap-3">
            <Badge tone="highlight">{modeLabel}</Badge>
            <h2 className="text-h3">{title}</h2>
            <p>{details}</p>
            <p className="text-small text-muted-foreground">
              Code: <strong className="text-foreground">{code}</strong>
            </p>
          </Card>
        ))}
      </ul>
    </>
  );
}
