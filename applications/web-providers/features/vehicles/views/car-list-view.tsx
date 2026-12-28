import Link from "next/link";
import { Badge, Card, CarIllustration, EmptyState, Pagination, PlusIcon, Price, buttonVariants } from "@car-rentals/ui";
import type { CarListState } from "../hooks/use-car-list";

export function CarListView({ listRef, cars, total, page, pageCount, pageSize, getPageHref }: Omit<CarListState, "status">) {
  const addCar = (
    <Link href="/vehicles/new" className={buttonVariants({ className: "self-start" })}>
      <PlusIcon /> Add a car
    </Link>
  );
  if (total === 0) {
    return <EmptyState icon={<CarIllustration type="SUV" className="fx-slide-in-left w-32" />} classNames={{ icon: "bg-transparent" }} title="You have no cars yet" description="Add your first car. Customers can book it as soon as we have checked it." action={addCar} />;
  }
  return (
    <section ref={listRef} aria-label="Cars" className="flex scroll-mt-8 flex-col gap-4">
      {addCar}
      <ul className="auto-grid">
        {cars.map(({ id, name, plate, details, centre, dailyRate, check }) => (
          <Card key={id} as="li" interactive>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-h3">
                  <Link href={`/vehicles/${id}`} className="after:absolute after:inset-0">
                    {name}
                  </Link>
                </h2>
                <Badge tone={check.state.tone}>{check.state.label}</Badge>
              </div>
              <p className="font-mono text-small">{plate}</p>
              <p className="text-small text-muted-foreground">{details}</p>
              <p className="text-small text-muted-foreground">{centre}</p>
            </div>
            <Price amount={dailyRate} period="/day" size="sm" className="mt-auto" />
          </Card>
        ))}
      </ul>
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}
