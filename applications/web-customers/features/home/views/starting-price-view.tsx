import Link from "next/link";
import { Button, Price, Skeleton } from "@car-rentals/ui";
import type { PricePart } from "../hooks/use-starting-price";

/** Same height in every state, so the cards don't jump. */
const BOX = "flex min-h-14 flex-col justify-center";

export function StartingPriceView({ parts }: { parts: PricePart[] }) {
  if (parts.length === 0) {
    return (
      <p className={BOX}>
        <Link href="/pricing" className="link relative self-start">
          See the prices
        </Link>
      </p>
    );
  }
  return (
    <div className={BOX}>
      <p className="text-caption text-muted-foreground">From</p>
      <p className="flex flex-wrap items-baseline gap-x-2">
        {parts.map(({ amount, unit }, i) => (
          <span key={unit} className="whitespace-nowrap">
            {i > 0 && "+ "}
            <Price amount={amount} period={unit} className="flex-nowrap gap-x-1" />
          </span>
        ))}
      </p>
    </div>
  );
}

export function StartingPriceSkeleton() {
  return (
    <div role="status" className={BOX}>
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-6 w-44" />
    </div>
  );
}

export function StartingPriceError({ onRetry, isRetrying }: { onRetry?: () => void; isRetrying: boolean }) {
  return (
    <div className={BOX}>
      <p className="text-small">We couldn&apos;t load the price.</p>
      {onRetry && (
        <Button variant="link" size="sm" onClick={onRetry} loading={isRetrying} className="relative self-start px-0">
          Try again
        </Button>
      )}
    </div>
  );
}
