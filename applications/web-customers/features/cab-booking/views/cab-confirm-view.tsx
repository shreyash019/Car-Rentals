import type { ReactNode } from "react";
import Link from "next/link";
import type { CabQuoteView } from "@car-rentals/core";
import { Alert, Button, CarIllustration, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";

type CabConfirmViewProps = {
  quote: CabQuoteView;
  facts: ReactNode;
  error?: string;
};

export function CabConfirmView({ quote, facts, error }: CabConfirmViewProps) {
  return (
    <>
      <div className="flex items-center gap-4">
        <CarIllustration type={quote.type} className="w-28 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-h3">{quote.title}</h2>
          <p className="text-small text-muted-foreground">{quote.eta}</p>
        </div>
      </div>
      {facts}
      <PriceBreakdown
        lines={quote.price.lines}
        total={quote.price.total}
        totalLabel="Fare"
        note={`This price is valid until ${quote.validUntil}. You pay after the trip.`}
        className="border-t border-border pt-6"
      />
      {error && <Alert tone="danger">{error}</Alert>}
    </>
  );
}

type BookActionProps = {
  /** Car type, e.g. "Sedan". */
  title: string;
  /** Set when nobody is logged in. */
  loginHref?: string;
  isBusy: boolean;
  onConfirm: () => void;
};

export function BookAction({ title, loginHref, isBusy, onConfirm }: BookActionProps) {
  if (loginHref) {
    return (
      <Link href={loginHref} className={buttonVariants({ size: "lg", fullWidth: true })}>
        Log in to book
      </Link>
    );
  }
  return (
    <Button size="lg" fullWidth onClick={onConfirm} loading={isBusy}>
      Book {title}
    </Button>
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
