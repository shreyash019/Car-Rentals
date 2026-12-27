import type { Fact } from "@car-rentals/core";
import { Card } from "@car-rentals/ui";
import { FactList } from "@car-rentals/web-kit/views";

export function DriverFactsView({ facts }: { facts: Fact[] }) {
  return (
    <Card as="section" aria-labelledby="details">
      <h2 id="details" className="text-h3">
        Your details
      </h2>
      <FactList facts={facts} />
      <p className="text-small text-muted-foreground">Is something wrong? Your partner can change your phone number.</p>
    </Card>
  );
}
