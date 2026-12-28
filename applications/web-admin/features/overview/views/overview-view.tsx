import type { ReactNode } from "react";
import Link from "next/link";
import { Card, EmptyState, StatCard } from "@car-rentals/ui";
import type { OverviewState } from "../hooks/use-overview";

type OverviewViewProps = Omit<OverviewState, "status"> & {
  /** What is earned, to pay and pending. */
  money: ReactNode;
};

export function OverviewView({ numbers, todo, history, money }: OverviewViewProps) {
  return (
    <>
      <section aria-label="Numbers" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {numbers.map(({ label, value }) => (
          <StatCard key={label} label={label} value={value} />
        ))}
      </section>
      <div className="grid items-start gap-gutter xl:grid-cols-2">
        <section aria-labelledby="todo" className="flex flex-col gap-4">
          <h2 id="todo" className="text-h3">
            Needs you
          </h2>
          {todo.length === 0 && <EmptyState size="sm" title="Nothing is waiting" description="New checks and problems appear here." />}
          {todo.map(({ id, title, allHref, count, items }) => (
            <Card key={id} as="section" aria-labelledby={id} className="gap-2">
              <h3 id={id} className="text-h4">
                {title} ({count})
              </h3>
              <LinkListView items={items} />
              <AllLinkView href={allHref} />
            </Card>
          ))}
        </section>
        <section aria-labelledby="history" className="flex flex-col gap-4">
          <h2 id="history" className="text-h3">
            Last changes
          </h2>
          <Card className="gap-2">
            {history.length > 0 ? <LinkListView items={history} /> : <p className="text-muted-foreground">Nothing has changed yet.</p>}
            <AllLinkView href="/audit" />
          </Card>
        </section>
      </div>
      {money}
    </>
  );
}

function LinkListView({ items }: { items: OverviewState["history"] }): ReactNode {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map(({ id, href, title, note }) => (
        <li key={id} className="flex flex-col py-3 first:pt-0">
          <Link href={href} className="link self-start">
            {title}
          </Link>
          <span className="line-clamp-2 text-small break-words text-muted-foreground">{note}</span>
        </li>
      ))}
    </ul>
  );
}

const AllLinkView = ({ href }: { href: string }) => (
  <Link href={href} className="link self-start text-small">
    See all
  </Link>
);
