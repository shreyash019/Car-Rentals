import type { ReactNode } from "react";
import Link from "next/link";
import { AvailabilityCalendar, Badge, Breadcrumbs, Card, ImageGallery, Price, Rating, Skeleton } from "@car-rentals/ui";
import type { CarState } from "../hooks/use-car";

type CarDetailsViewProps = Omit<CarState, "status"> & { facts: ReactNode; search: ReactNode; offer: ReactNode };

const RULES = [
  "You need an approved driving licence to book. Bring the original when you collect the car.",
  "You pay the rental and the deposit together.",
  "Return the car on time, undamaged and with the same amount of fuel. Otherwise the cost is taken from your deposit.",
  "You never pay more than the deposit for a late return, damage or missing fuel.",
  "You can cancel until you collect the car, and get all your money back.",
];

const COLUMNS = "grid items-start gap-gutter lg:grid-cols-2";

export function CarDetailsView({ car, carsHref, calendar, facts, search, offer }: CarDetailsViewProps) {
  const { name, details, rating, dailyRate, images, centre } = car;
  return (
    <>
      <Breadcrumbs linkComponent={Link} items={[{ label: "Self-drive", href: carsHref }, { label: name }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1>{name}</h1>
          <p className="text-muted-foreground">{details}</p>
          {rating > 0 ? <Rating value={rating} size="sm" /> : <Badge className="self-start">New</Badge>}
        </div>
        <Price amount={dailyRate} period="/day" size="lg" />
      </div>
      <div className={COLUMNS}>
        <ImageGallery images={images} label={`Photos of ${name}`} />
        <section aria-labelledby="book" className="flex flex-col gap-4">
          <h2 id="book" className="text-h3">
            Book this car
          </h2>
          {search}
          {offer}
        </section>
      </div>
      <div className={COLUMNS}>
        <Card as="section" aria-labelledby="details">
          <h2 id="details" className="text-h3">
            Details
          </h2>
          {facts}
          <h3 className="border-t border-border pt-4 text-h4">Pick-up and return</h3>
          <p>
            <Link href={`/centres/${centre.id}`} className="link">
              {centre.name}
            </Link>
            <br />
            {centre.address}
            <br />
            {centre.hours}
          </p>
        </Card>
        <Card as="section" aria-labelledby="free-days">
          <h2 id="free-days" className="text-h3">
            Free days
          </h2>
          <AvailabilityCalendar {...calendar} label={`Days when ${name} is taken`} onChange={() => {}} readOnly />
          <p className="text-small text-muted-foreground">
            {calendar.value && "The days you chose are highlighted. "}
            On the first and last taken day, the car can still be free for some hours. Choose your times to check.
          </p>
        </Card>
      </div>
      <section aria-labelledby="rules" className="flex flex-col gap-4">
        <h2 id="rules" className="text-h3">
          Rules
        </h2>
        <ul className="flex max-w-3xl list-disc flex-col gap-2 ps-5">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function CarDetailsSkeleton() {
  return (
    <div role="status" className="stack">
      <span className="sr-only">Loading…</span>
      <Skeleton className="w-40" />
      <Skeleton className="h-12 w-64" />
      <div className={COLUMNS}>
        <Skeleton className="aspect-video h-auto rounded-card" />
        <Skeleton className="h-72 rounded-card" />
      </div>
      <div className={COLUMNS}>
        <Skeleton className="h-72 rounded-card" />
        <Skeleton className="h-72 rounded-card" />
      </div>
    </div>
  );
}
