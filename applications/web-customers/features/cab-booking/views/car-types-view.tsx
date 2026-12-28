import type { ReactNode } from "react";
import Link from "next/link";
import type { OfferView } from "@car-rentals/core";
import { Price, PriceBreakdown, buttonVariants } from "@car-rentals/ui";

type CarTypesViewProps = {
  distance: string;
  chosen?: OfferView;
  /** The car types to choose from. */
  picker: ReactNode;
};

/** One row for each car type, and the full price of the chosen one. */
export function CarTypesView({ distance, chosen, picker }: CarTypesViewProps) {
  return (
    <>
      <div className="flex flex-col gap-3">
        <p role="status" className="text-small text-muted-foreground">
          Your trip is about {distance}.
        </p>
        {picker}
      </div>
      {chosen && (
        <section aria-labelledby="fare" className="flex flex-col gap-3 border-t border-border pt-6">
          <h2 id="fare" className="text-h4">
            Fare for {chosen.title}
          </h2>
          <PriceBreakdown lines={chosen.price.lines} total={chosen.price.total} totalLabel="Fare" note="You pay after the trip." />
        </section>
      )}
    </>
  );
}

export function ChooseCarAction({ title, price, href }: OfferView & { href: string }) {
  return (
    <Link href={href} className={buttonVariants({ size: "lg", fullWidth: true })}>
      <span>
        Confirm {title} - <Price amount={price.total} size="sm" />
      </span>
    </Link>
  );
}
