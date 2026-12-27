import Link from "next/link";
import { Alert, AvailabilityCalendar, Button, Card } from "@car-rentals/ui";
import type { CarCalendarState } from "../hooks/use-car-calendar";

export function CarCalendarView({ carHref, name, calendar, blocks, error, canBlock, isBlocking, onBlock, onUnblock }: Omit<CarCalendarState, "status">) {
  return (
    <>
      <p>
        <Link href={carHref} className="link">
          {name}
        </Link>
      </p>
      <div className="grid items-start gap-gutter xl:grid-cols-2">
        <Card as="section" aria-labelledby="days">
          <h2 id="days" className="text-h3">
            Block days
          </h2>
          <p className="text-muted-foreground">Choose the first and the last day you need the car. Customers can&apos;t book it then.</p>
          <AvailabilityCalendar {...calendar} />
          {error && <Alert tone="danger">{error}</Alert>}
          <Button onClick={onBlock} disabled={!canBlock} loading={isBlocking} className="w-full sm:w-auto sm:self-start">
            Block these days
          </Button>
        </Card>
        <Card as="section" aria-labelledby="blocks">
          <h2 id="blocks" className="text-h3">
            Blocked days
          </h2>
          {blocks.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {blocks.map(({ id, label, isBusy }) => (
                <li key={id} className="flex flex-wrap items-center justify-between gap-2">
                  {label}
                  <Button size="sm" variant="outline" onClick={() => onUnblock(id)} loading={isBusy} aria-label={`Free ${label}`}>
                    Free
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">You haven&apos;t blocked any days.</p>
          )}
        </Card>
      </div>
    </>
  );
}
