import { Alert, Button, Dialog, PriceBreakdown, Select, Skeleton, TriggerButton } from "@car-rentals/ui";
import type { ExtendBookingState } from "../hooks/use-extend-booking";

export function ExtendBookingView({ isOpen, onOpenChange, options, end, onChooseEnd, preview, error, isBusy, onExtend }: ExtendBookingState) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Extend your booking"
      description="You keep the same car. You pay for the extra time after the trip."
      trigger={
        <TriggerButton variant="outline" fullWidth>
          Extend booking
        </TriggerButton>
      }
      footer={({ close }) => (
        <>
          <Button variant="outline" onClick={close} disabled={isBusy}>
            Keep the old time
          </Button>
          <Button onClick={onExtend} loading={isBusy} disabled={preview.status !== "READY"}>
            Extend booking
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4">
        <Select label="Extra time" options={options} value={end} onChange={(e) => onChooseEnd(e.target.value)} disabled={isBusy} />
        {error && <Alert tone="danger">{error}</Alert>}
        <Preview preview={preview} />
      </div>
    </Dialog>
  );
}

function Preview({ preview }: Pick<ExtendBookingState, "preview">) {
  switch (preview.status) {
    case "LOADING":
      return (
        <div role="status" aria-label="Loading the new price" className="flex flex-col gap-4">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-40" />
        </div>
      );
    case "ERROR":
      return (
        <Alert
          tone="warning"
          title={preview.code === "EXTENSION_UNAVAILABLE" ? "This isn't possible" : "We couldn't load the new price"}
          action={
            preview.onRetry && (
              <Button size="sm" variant="outline" onClick={preview.onRetry} loading={preview.isRetrying}>
                Try again
              </Button>
            )
          }
        >
          {preview.message}
        </Alert>
      );
    case "READY": {
      const { end, extra, price } = preview.data;
      return (
        <div role="status" className="flex flex-col gap-4">
          <p>
            Your booking then ends on <strong>{end}</strong> and costs about <strong>{extra}</strong> more.
          </p>
          <PriceBreakdown lines={price.lines} total={price.total} totalLabel="New estimate" className="border-t border-border pt-4" />
        </div>
      );
    }
  }
}
