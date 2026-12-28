import Link from "next/link";
import type { CarView } from "@car-rentals/core";
import { Badge, Card, CardMedia, CarPicture, Price, Rating, buttonVariants } from "@car-rentals/ui";
import { CarFeatures } from "./car-features";

/** Cars to choose from. The whole card opens the car. */
export function CarCards({ cars }: { cars: (CarView & { href: string })[] }) {
  return (
    <ul className="auto-grid">
      {cars.map(({ id, name, type, typeLabel, photo, centre, rating, dailyRate, href, ...features }) => (
        <Card key={id} as="li" interactive className="gap-3 [--card-p:1rem]">
          <CardMedia>
            <CarPicture type={type} photo={photo} />
          </CardMedia>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-h4">
              <Link href={href} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h3>
            {rating > 0 ? <Rating value={rating} size="sm" className="shrink-0" /> : <Badge>New</Badge>}
          </div>
          <CarFeatures {...features} />
          <p className="text-small text-muted-foreground">
            {typeLabel} · {centre}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
            <Price amount={dailyRate} period="/day" />
            {/* The name is the link. This only shows that the card can be opened. */}
            <span aria-hidden="true" className={buttonVariants({ size: "sm" })}>
              See this car
            </span>
          </div>
        </Card>
      ))}
    </ul>
  );
}
