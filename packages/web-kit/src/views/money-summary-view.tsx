import type { ReactNode } from "react";
import { formatRupees, formatRupeesShort, type MoneyCardView, type MoneySummaryView as MoneySummary } from "@car-rentals/core";
import { ArrowRightIcon, BarChart, Card, ClockIcon, KeyIcon, Price, SplitBar, StatCard, WalletIcon } from "@car-rentals/ui";

const ICONS: Record<MoneyCardView["id"], { icon: ReactNode; tone: string }> = {
  earned: { icon: <WalletIcon />, tone: "tone-success-subtle" },
  "to-pay": { icon: <ArrowRightIcon />, tone: "tone-callout-subtle" },
  pending: { icon: <ClockIcon />, tone: "tone-info-subtle" },
  held: { icon: <KeyIcon />, tone: "tone-muted" },
};
/** No empty place at the end of a row. */
const COLUMNS: Record<number, string> = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 xl:grid-cols-4" };

type MoneySummaryViewProps = {
  money: MoneySummary;
  /** For a first page: without the split, and with a link to all numbers. */
  link?: ReactNode;
};

/** What is earned, to pay and pending, as numbers and as charts. The same for partners, drivers and admins. */
export function MoneySummaryView({ money: { cards, split, weeks }, link }: MoneySummaryViewProps) {
  const showsSplit = split && !link;
  return (
    <>
      <section aria-label="Money" className={`grid gap-4 ${COLUMNS[cards.length] ?? ""}`}>
        {cards.map(({ id, label, amount, hint }) => (
          <StatCard
            key={id}
            label={label}
            value={<Price amount={amount} size="lg" />}
            hint={hint}
            icon={ICONS[id].icon}
            classNames={{ icon: `${ICONS[id].tone} grid size-8 place-items-center rounded-control` }}
          />
        ))}
      </section>
      <div className={showsSplit ? "grid items-start gap-gutter xl:grid-cols-2" : "max-w-3xl"}>
        {showsSplit && (
          <Card as="section" aria-labelledby="split" className="gap-4">
            <div>
              <h2 id="split" className="text-h3">
                Where the money goes
              </h2>
              <p className="text-small text-muted-foreground">{split.note}</p>
            </div>
            <SplitBar label="Where the money goes" parts={split.parts} formatValue={formatRupees} />
          </Card>
        )}
        <Card as="section" aria-labelledby="weeks" className="gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="weeks" className="text-h3">
              Earned in the last 8 weeks
            </h2>
            {link}
          </div>
          {weeks.isEmpty ? (
            <p className="text-muted-foreground">Nothing was earned in the last 8 weeks. New money shows up here as soon as a booking is finished.</p>
          ) : (
            <BarChart
              label="Earned in the last 8 weeks"
              data={weeks.items.map(({ paid, pending, ...week }) => ({ ...week, parts: { paid, pending } }))}
              series={[
                { id: "paid", label: weeks.paidLabel, tone: "primary" },
                { id: "pending", label: weeks.pendingLabel, tone: "callout" },
              ]}
              formatValue={formatRupees}
              formatShort={formatRupeesShort}
            />
          )}
        </Card>
      </div>
    </>
  );
}
