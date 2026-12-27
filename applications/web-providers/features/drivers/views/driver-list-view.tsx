import Link from "next/link";
import { Avatar, Badge, Card, EmptyState, Pagination, PlusIcon, Rating, buttonVariants } from "@car-rentals/ui";
import type { DriverListState } from "../hooks/use-driver-list";

export function DriverListView({ listRef, drivers, total, page, pageCount, pageSize, getPageHref }: Omit<DriverListState, "status">) {
  const addDriver = (
    <Link href="/drivers/new" className={buttonVariants({ className: "self-start" })}>
      <PlusIcon /> Add a driver
    </Link>
  );
  if (total === 0) {
    return <EmptyState title="You have no drivers yet" description="Without a driver, your cars can only be booked for self-drive." action={addDriver} />;
  }
  return (
    <section ref={listRef} aria-label="Drivers" className="flex scroll-mt-24 flex-col gap-4">
      {addDriver}
      <ul className="auto-grid">
        {drivers.map(({ id, name, phone, rating, isOnline, check }) => (
          <Card key={id} as="li" interactive>
            <div className="flex items-center gap-4">
              <Avatar name={name} />
              <div className="min-w-0 flex-1">
                <h2 className="text-h4">
                  <Link href={`/drivers/${id}`} className="after:absolute after:inset-0">
                    {name}
                  </Link>
                </h2>
                <p className="text-small text-muted-foreground">{phone}</p>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-2">
              <Badge tone={check.state.tone}>{check.state.label}</Badge>
              {check.isApproved && <Badge tone={isOnline ? "success" : "neutral"}>{isOnline ? "Online" : "Offline"}</Badge>}
              {rating > 0 && <Rating value={rating} size="sm" />}
            </div>
          </Card>
        ))}
      </ul>
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}
