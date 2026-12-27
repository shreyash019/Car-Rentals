import type { ReactNode } from "react";
import Link from "next/link";
import type { CabQuoteView } from "@car-rentals/core";
import { Alert, Button, Card, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import { TripMap } from "./trip-map";

type CabConfirmViewProps = {
  quote: CabQuoteView;
  facts: ReactNode;
  mapStyleUrl?: string;
  /** Set when nobody is logged in. */
  loginHref?: string;
  error?: string;
  isBusy: boolean;
  onConfirm: () => void;
};

export function CabConfirmView({ quote, facts, mapStyleUrl, loginHref, error, isBusy, onConfirm }: CabConfirmViewProps) {
  return (
    <div className="grid items-start gap-gutter lg:grid-cols-2">
      <Card>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-h3">{quote.title}</h2>
          <span className="text-small text-muted-foreground">{quote.eta}</span>
        </div>
        {facts}
        <PriceBreakdown
          lines={quote.price.lines}
          total={quote.price.total}
          totalLabel="Fare"
          note={`This price is valid until ${quote.validUntil}. You pay after the trip.`}
          className="border-t border-border pt-4"
        />
        {error && <Alert tone="danger">{error}</Alert>}
        {loginHref ? (
          <Link href={loginHref} className={buttonVariants({ size: "lg", fullWidth: true })}>
            Log in to confirm
          </Link>
        ) : (
          <Button size="lg" fullWidth onClick={onConfirm} loading={isBusy}>
            Confirm {quote.title}
          </Button>
        )}
      </Card>
      <TripMap map={quote.map} styleUrl={mapStyleUrl} />
    </div>
  );
}

export function QuoteTooOldView({ newPriceHref }: { newPriceHref: string }) {
  return (
    <EmptyState
      role="status"
      title="This price has expired"
      description="Prices are valid for a few minutes. Get a new one to book your cab."
      action={
        <Link href={newPriceHref} className={buttonVariants()}>
          Get a new price
        </Link>
      }
    />
  );
}
