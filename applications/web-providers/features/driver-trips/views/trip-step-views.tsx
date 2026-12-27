import { Alert, Button, ConfirmDialog, Input, OtpInput, TriggerButton } from "@car-rentals/ui";
import type { FinishTripState } from "../hooks/use-finish-trip";
import type { StartTripState } from "../hooks/use-start-trip";

type ArriveViewProps = { isBusy: boolean; formError?: string | null; onArrive: () => void };

export function ArriveView({ isBusy, formError, onArrive }: ArriveViewProps) {
  return (
    <>
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Button size="lg" fullWidth onClick={onArrive} loading={isBusy}>
        I have arrived
      </Button>
    </>
  );
}

export function StartTripView({ formRef, code, codeError, onCodeChange, formError, isBusy, onSubmit }: StartTripState) {
  return (
    <form ref={formRef} aria-label="Start the trip" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <OtpInput label="Start code" hint="The customer sees it on their trip page." length={4} value={code} onChange={onCodeChange} error={codeError} required className="mx-auto w-fit" />
      <Button type="submit" size="lg" fullWidth loading={isBusy}>
        Start trip
      </Button>
    </form>
  );
}

export function FinishCabView({ customer, formError, onFinish }: Pick<FinishTripState, "formError" | "onFinish"> & { customer: string }) {
  return (
    <>
      {formError && <Alert tone="danger">{formError}</Alert>}
      <ConfirmDialog
        title="Finish this trip?"
        description={`Only when ${customer} has arrived. You can't undo this.`}
        confirmLabel="Finish trip"
        cancelLabel="Not yet"
        onConfirm={onFinish}
        trigger={
          <TriggerButton size="lg" fullWidth>
            Finish trip
          </TriggerButton>
        }
      />
    </>
  );
}

export function FinishHourlyView({ kmField, kmError, formError, isBusy, onSubmit }: FinishTripState) {
  return (
    <form aria-label="Finish the trip" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Input {...kmField} label="Distance driven, in km" hint="From the start of this trip. The time is measured for you." inputMode="numeric" autoComplete="off" error={kmError} required />
      <Button type="submit" size="lg" fullWidth loading={isBusy}>
        Finish trip
      </Button>
    </form>
  );
}

export function CancelTripView({ note, onCancel }: { note: string; onCancel: () => Promise<void> }) {
  return (
    <ConfirmDialog
      title="Cancel this trip?"
      description={`${note} You can't take this trip again.`}
      confirmLabel="Cancel trip"
      cancelLabel="Keep trip"
      tone="danger"
      onConfirm={onCancel}
      trigger={
        <TriggerButton variant="outline" fullWidth>
          I can&apos;t do this trip
        </TriggerButton>
      }
    />
  );
}
