"use client";

import { IS_DEMO } from "@car-rentals/demo-panel";
import { FactList, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useReceipt } from "../hooks/use-receipt";
import { RatingGivenView } from "../views/rate-trip-view";
import { NoReceiptView, ReceiptView } from "../views/receipt-view";
import { RateTrip } from "./rate-trip";

export function Receipt({ bookingId }: { bookingId: string }) {
  const { booking, onPrint } = useReceipt(bookingId);
  if (booking.status === "LOADING") return <PanelSkeleton />;
  if (booking.status === "ERROR") return <LoadError title="We couldn't load this receipt" {...booking} />;
  const { payment, checkout, facts, canRate, driverName, rating } = booking.data;
  if (!payment || checkout !== "PAID") return <NoReceiptView bookingId={bookingId} />;
  return (
    <>
      <ReceiptView booking={{ ...booking.data, payment }} facts={<FactList facts={facts} />} isDemo={IS_DEMO} onPrint={onPrint} />
      {canRate && driverName && <RateTrip bookingId={bookingId} driverName={driverName} />}
      {rating && <RatingGivenView {...rating} />}
    </>
  );
}
