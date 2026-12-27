import Link from "next/link";
import type { OfferView } from "@car-rentals/core";
import { Button, Card, PriceBreakdown, Skeleton, buttonVariants } from "@car-rentals/ui";

type OfferListProps = {
  /** With `href`, choosing opens that page. */
  offers: (OfferView & { href?: string })[];
  totalLabel: string;
  /** Text of the links. Default: "Choose" and the car type. */
  linkLabel?: string;
  /** For offers without `href`. */
  onChoose?: (quoteId: string) => void;
  /** Quote that is being booked. */
  busyId?: string;
};

/** Vehicle types with every part of the price. */
export function OfferList({ offers, totalLabel, linkLabel, onChoose, busyId }: OfferListProps) {
  return (
    <ul className="auto-grid">
      {offers.map(({ id, quoteId, title, detail, price, href }) => (
        <Card key={id} as="li">
          <div className="flex items-baseline justify-between gap-4">
            <h3>{title}</h3>
            {detail && <span className="text-small text-muted-foreground">{detail}</span>}
          </div>
          <PriceBreakdown lines={price.lines} total={price.total} totalLabel={totalLabel} className="mt-auto" />
          {href ? (
            <Link href={href} className={buttonVariants({ fullWidth: true })}>
              {linkLabel ?? `Choose ${title}`}
            </Link>
          ) : (
            onChoose && (
              <Button fullWidth onClick={() => onChoose(quoteId)} loading={busyId === quoteId} disabled={busyId !== undefined}>
                Choose {title}
              </Button>
            )
          )}
        </Card>
      ))}
    </ul>
  );
}

export function OfferListSkeleton() {
  return (
    <div className="auto-grid">
      {["a", "b", "c", "d"].map((id) => (
        <Card key={id}>
          <Skeleton className="h-7 w-32" />
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton className="h-8" />
        </Card>
      ))}
    </div>
  );
}
