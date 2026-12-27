import Link from "next/link";
import { Badge, Button, Card, EmptyState, Pagination } from "@car-rentals/ui";
import type { NotificationListState } from "../hooks/use-notification-list";

export function NotificationsView({ listRef, messages, newCount, isMarking, onMarkAll, total, page, pageCount, pageSize, getPageHref }: Omit<NotificationListState, "status">) {
  if (messages.length === 0) {
    return <EmptyState title="You have no messages yet" description="News about your bookings, payments and driving licence appears here." />;
  }
  return (
    <section ref={listRef} aria-labelledby="messages" className="flex max-w-3xl scroll-mt-24 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="messages" className="text-h3">
          Messages
        </h2>
        <Button variant="outline" size="sm" onClick={onMarkAll} loading={isMarking} disabled={newCount === 0}>
          Mark all as read
        </Button>
      </div>
      <p role="status" className="text-muted-foreground">
        {newCount === 0 ? "You have read everything." : `${newCount} new`}
      </p>
      <ul className="flex flex-col gap-4">
        {messages.map(({ id, title, message, time, isNew, href, onOpen }) => (
          <Card key={id} as="li" interactive className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-h4">
                <Link href={href} onClick={onOpen} className="after:absolute after:inset-0">
                  {title}
                </Link>
              </h3>
              {isNew && <Badge tone="info">New</Badge>}
            </div>
            <p>{message}</p>
            <p className="text-small text-muted-foreground">{time}</p>
          </Card>
        ))}
      </ul>
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}
