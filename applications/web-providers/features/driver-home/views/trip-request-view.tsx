import type { TripRequestView as Request } from "@car-rentals/core";
import { Button, Card, MapView, Price } from "@car-rentals/ui";
import type { TripRequestState } from "../hooks/use-trip-request";

type TripRequestViewProps = TripRequestState & { request: Request };

export function TripRequestView({ request, timeLeft, isClosed, isAccepting, isRefusing, onAccept, onRefuse }: TripRequestViewProps) {
  const { pickup, drop, toPickup, distance, car, earn, mapLabel, markers, route } = request;
  return (
    <Card as="section" aria-labelledby="request" className="border-primary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="request" className="text-h3">
          New trip request
        </h2>
        <p className="font-medium tabular-nums">{timeLeft}</p>
      </div>
      <p>
        You will earn about <Price amount={earn} />
      </p>
      <p>
        <span className="font-medium">
          {pickup} → {drop}
        </span>
        <span className="block text-small text-muted-foreground">
          {toPickup}, then {distance}
          <br />
          {car}
        </span>
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="lg" onClick={onRefuse} loading={isRefusing} disabled={isClosed}>
          No, thanks
        </Button>
        <Button size="lg" onClick={onAccept} loading={isAccepting} disabled={isClosed}>
          Accept
        </Button>
      </div>
      <MapView label={mapLabel} markers={markers} route={route} />
    </Card>
  );
}
