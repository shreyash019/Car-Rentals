import type { ReactNode } from "react";
import { Avatar, Badge, Button, Card, Rating } from "@car-rentals/ui";
import { FactList } from "@car-rentals/web-kit/views";
import type { DriverState } from "../hooks/use-driver";

type DriverDetailsViewProps = Pick<DriverState, "driver" | "changeLabel" | "onChange"> & {
  /** The papers. */
  children: ReactNode;
};

export function DriverDetailsView({ driver, changeLabel, onChange, children }: DriverDetailsViewProps) {
  const { name, email, phone, rating, isOnline, check } = driver;
  return (
    <div className="grid items-start gap-gutter xl:grid-cols-2">
      <Card as="section" aria-labelledby="driver">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={name} />
          <h2 id="driver" className="min-w-0 flex-1 text-h3">
            {name}
          </h2>
          {check.isApproved && <Badge tone={isOnline ? "success" : "neutral"}>{isOnline ? "Online" : "Offline"}</Badge>}
        </div>
        {rating > 0 ? <Rating value={rating} size="sm" /> : <p className="text-small text-muted-foreground">No ratings yet</p>}
        <FactList
          facts={[
            { label: "Phone", value: phone },
            { label: "Email", value: email },
          ]}
        />
        {changeLabel && (
          <Button variant="outline" onClick={onChange} className="w-full sm:w-auto sm:self-start">
            {changeLabel}
          </Button>
        )}
      </Card>
      {children}
    </div>
  );
}
