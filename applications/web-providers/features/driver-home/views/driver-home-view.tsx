import type { ReactNode } from "react";
import { Alert, Card, CarIllustration, EmptyState, Price, StatCard, Switch } from "@car-rentals/ui";
import { NeedsYouView } from "@car-rentals/web-kit/views";
import type { DriverHomeState } from "../hooks/use-driver-home";

type DriverHomeViewProps = Omit<DriverHomeState, "status"> & {
  request?: ReactNode;
  /** Cards of the trips, from the trips feature. */
  current?: ReactNode;
  next?: ReactNode;
  /** What is earned and pending. */
  money: ReactNode;
};

export function DriverHomeView({ home, needsYou, checkNote, request, current, next, money, isOnline, canSwitch, onSwitch, switchNote, isWaiting }: DriverHomeViewProps) {
  const { blockedReason, today } = home;
  return (
    <div className="flex max-w-2xl flex-col gap-gutter">
      {/* Always there, so screen readers say when a request comes in. */}
      <p role="status" className="sr-only">
        {request ? "New trip request" : ""}
      </p>
      <NeedsYouView items={needsYou}>{request}</NeedsYouView>
      {blockedReason && (
        <Alert tone="danger" title="You're blocked, so you get no new trips">
          {blockedReason}
        </Alert>
      )}
      {checkNote && (
        <Alert tone="info" title="You can't go online yet">
          {checkNote}
        </Alert>
      )}
      <Card padding="sm">
        <Switch
          label={isOnline ? "You're online" : "You're offline"}
          description={switchNote}
          checked={isOnline}
          onChange={(event) => onSwitch(event.target.checked)}
          disabled={!canSwitch}
        />
      </Card>
      {current && (
        <section aria-labelledby="current" className="flex flex-col gap-4">
          <h2 id="current">
            Current trip
          </h2>
          {current}
        </section>
      )}
      {isWaiting && (
        <EmptyState
          icon={<CarIllustration type="SEDAN" className={isOnline ? "fx-float w-28" : "w-28"} />}
          classNames={{ icon: "bg-transparent" }}
          title={isOnline ? "Waiting for a trip" : "You're offline"}
          description={isOnline ? "Keep this page open. A request shows up here, and you have 60 seconds to answer." : canSwitch ? "Go online when you're ready to drive." : "You can't get trips right now."}
        />
      )}
      {next && (
        <section aria-labelledby="next" className="flex flex-col gap-4">
          <h2 id="next">
            Coming up
          </h2>
          {next}
        </section>
      )}
      <section aria-labelledby="today" className="flex flex-col gap-4">
        <h2 id="today">
          Today
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Finished trips" value={today.trips} />
          <StatCard label="Earned" value={<Price amount={today.earned} />} />
        </div>
      </section>
      {money}
    </div>
  );
}
