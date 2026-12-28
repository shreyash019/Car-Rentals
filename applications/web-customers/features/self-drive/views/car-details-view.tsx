import type { ReactNode } from "react";
import Link from "next/link";
import { AvailabilityCalendar, Badge, Breadcrumbs, CarScene, ImageGallery, Rating, Skeleton } from "@car-rentals/ui";
import type { CarState } from "../hooks/use-car";
import { CarFeatures } from "./car-features";

type CarDetailsViewProps = Omit<CarState, "status"> & {
  facts: ReactNode;
  /** An `ActionBox`. Its button is a child of this page on phones, so it can stay at the bottom of the screen. */
  booking: ReactNode;
};

const RULES = [
  "You need an approved driving licence to book. Bring the original when you collect the car.",
  "You pay the rental and the deposit together.",
  "Return the car on time, undamaged and with the same amount of fuel. Otherwise the cost is taken from your deposit.",
  "You never pay more than the deposit for a late return, damage or missing fuel.",
  "You can cancel until you collect the car, and get all your money back.",
];

/** Phones: one column. Large screens: the booking box is on the right, next to everything else. */
const PAGE = "flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-8";
const SECTION = "flex min-w-0 flex-col gap-4";

export function CarDetailsView({ car, carsHref, calendar, facts, booking }: CarDetailsViewProps) {
  const { name, type, typeLabel, rating, images, centre } = car;
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs linkComponent={Link} items={[{ label: "Self-drive", href: carsHref }, { label: name }]} />
      <div className={PAGE}>
        <div className={SECTION}>
          <ImageGallery images={images} label={`Photos of ${name}`} fallback={<CarScene type={type} />} />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <h1 className="text-h2">{name}</h1>
              {rating > 0 ? <Rating value={rating} size="sm" /> : <Badge>New</Badge>}
            </div>
            <p className="text-muted-foreground">
              {typeLabel} at {centre.name}
            </p>
            <CarFeatures {...car} />
          </div>
        </div>

        {booking}

        <div className="flex min-w-0 flex-col gap-8 max-lg:[&_:is(a,button)]:scroll-mb-28">
          <div className="grid gap-8 border-t border-border pt-8 sm:grid-cols-2">
            <section aria-labelledby="details" className={SECTION}>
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
            </section>
            <section aria-labelledby="free-days" className={SECTION}>
              <h2 id="free-days" className="text-h3">
                Free days
              </h2>
              <AvailabilityCalendar {...calendar} label={`Days when ${name} is taken`} onChange={() => {}} readOnly />
              <p className="text-small text-muted-foreground">
                {calendar.value && "The days you chose are highlighted. "}
                On the first and last taken day, the car can still be free for some hours. Choose your times to check.
              </p>
            </section>
          </div>
          <section aria-labelledby="rules" className={`${SECTION} border-t border-border pt-8`}>
            <h2 id="rules" className="text-h3">
              Rules
            </h2>
            <ul className="flex max-w-3xl list-disc flex-col gap-2 ps-5">
              {RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export function CarDetailsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-5 w-40" />
      <div className={PAGE}>
        <div className={SECTION}>
          <Skeleton className="aspect-video h-auto rounded-card" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="w-40" />
        </div>
        <Skeleton className="h-88 rounded-card" />
        <Skeleton className="h-72 rounded-card" />
      </div>
    </div>
  );
}
