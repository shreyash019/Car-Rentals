import Link from "next/link";
import { Badge, Button, EmptyState, Pagination } from "@car-rentals/ui";
import type { NotificationListState } from "../hooks/use-notification-list";

export function NotificationsView({ listRef, messages, newCount, isMarking, onMarkAll, total, page, pageCount, pageSize, getPageHref }: Omit<NotificationListState, "status">) {
  if (messages.length === 0) {
    return <EmptyState title="You have no messages yet" description="News about your bookings, payments and driving licence appears here." />;
  }
  return (
    <section ref={listRef} aria-labelledby="messages" className="flex max-w-3xl scroll-mt-8 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 id="messages" className="text-h3">
            Messages
          </h2>
          <p role="status" className="text-small text-muted-foreground">
            {newCount === 0 ? "You have read everything." : `${newCount} new`}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onMarkAll} loading={isMarking} disabled={newCount === 0}>
          Mark all as read
        </Button>
      </div>
      <ul className="-mx-3 divide-y divide-border border-y border-border">
        {messages.map(({ id, title, message, time, isNew, href, onOpen }) => (
          <li key={id} className="relative flex flex-col gap-1 px-3 py-4 hover:bg-muted/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-body font-semibold">
                <Link href={href} onClick={onOpen} className="after:absolute after:inset-0">
                  {title}
                </Link>
              </h3>
              {isNew && <Badge tone="info">New</Badge>}
            </div>
            <p>{message}</p>
            <p className="text-small text-muted-foreground">{time}</p>
          </li>
        ))}
      </ul>
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}
