import type { ReactNode } from "react";
import Link from "next/link";
import type { BookingDetailsView } from "@car-rentals/core";
import { BRAND, Badge, Button, Card, CarIllustration, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import { DepositResultView } from "./deposit-result-view";

type ReceiptViewProps = {
  booking: BookingDetailsView & { payment: NonNullable<BookingDetailsView["payment"]> };
  facts: ReactNode;
  isDemo: boolean;
  onPrint: () => void;
};

export function ReceiptView({ booking, facts, isDemo, onPrint }: ReceiptViewProps) {
  const { modeLabel, carType, price, priceNote, payment, extraPayment, deposit } = booking;
  return (
    <Card as="article" className="max-w-2xl break-inside-avoid">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-display text-h4 font-semibold">{BRAND.name}</p>
          <p className="text-small text-muted-foreground">
            Receipt <span className="font-mono">{payment.id}</span>
          </p>
          <p className="text-small text-muted-foreground">{payment.time}</p>
          {extraPayment && (
            <p className="text-small text-muted-foreground">
              After the trip <span className="font-mono">{extraPayment.id}</span>, {extraPayment.time}
            </p>
          )}
        </div>
        <Badge tone={payment.state.tone}>{payment.state.label}</Badge>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <h2 className="text-h3">{modeLabel}</h2>
        {carType && <CarIllustration type={carType} className="w-28 shrink-0" />}
      </div>
      {facts}
      <PriceBreakdown lines={price.lines} total={price.total} note={priceNote} className="border-t border-border pt-4" />
      {deposit?.result && <DepositResultView state={deposit.state} result={deposit.result} />}
      {isDemo && <p className="text-caption text-muted-foreground">Sample receipt from a demo. No real money was paid.</p>}
      <Button variant="outline" onClick={onPrint} className="self-start print:hidden">
        Print
      </Button>
    </Card>
  );
}

export function NoReceiptView({ bookingId }: { bookingId: string }) {
  return (
    <EmptyState
      title="There's no receipt yet"
      description="You get it after the booking is paid."
      action={
        <Link href={`/bookings/${bookingId}`} className={buttonVariants()}>
          See the booking
        </Link>
      }
    />
  );
}
