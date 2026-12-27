import type { ReactNode } from "react";
import Link from "next/link";
import { Button, Card, Price, buttonVariants } from "@car-rentals/ui";
import { FactList } from "@car-rentals/web-kit/views";
import type { CarState } from "../hooks/use-car";

type CarDetailsViewProps = Pick<CarState, "car" | "availabilityHref" | "changeLabel" | "onChange"> & {
  /** The papers. */
  children: ReactNode;
};

export function CarDetailsView({ car, availabilityHref, changeLabel, onChange, children }: CarDetailsViewProps) {
  return (
    <div className="grid items-start gap-gutter xl:grid-cols-2">
      <Card as="section" aria-labelledby="car">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="car" className="text-h3">
            {car.name}
          </h2>
          <Price amount={car.dailyRate} period="/day" />
        </div>
        <FactList facts={car.facts} />
        <div className="flex flex-wrap gap-3">
          <Link href={availabilityHref} className={buttonVariants({ variant: "outline" })}>
            Free and blocked days
          </Link>
          {changeLabel && (
            <Button variant="outline" onClick={onChange}>
              {changeLabel}
            </Button>
          )}
        </div>
      </Card>
      {children}
    </div>
  );
}
