import Link from "next/link";
import type { CarView } from "@car-rentals/core";
import { Badge, Card, Price, Rating } from "@car-rentals/ui";

/** Cars to choose from. The whole card opens the car. */
export function CarCards({ cars }: { cars: (CarView & { href: string })[] }) {
  return (
    <ul className="auto-grid">
      {cars.map(({ id, name, details, centre, rating, dailyRate, href }) => (
        <Card key={id} as="li" interactive>
          <div className="flex flex-col gap-1">
            <h3>
              <Link href={href} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h3>
            <p className="text-small text-muted-foreground">{details}</p>
            <p className="text-small text-muted-foreground">{centre}</p>
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            <Price amount={dailyRate} period="/day" />
            {rating > 0 ? <Rating value={rating} size="sm" /> : <Badge>New</Badge>}
          </div>
        </Card>
      ))}
    </ul>
  );
}
