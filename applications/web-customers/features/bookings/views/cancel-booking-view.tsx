import { ConfirmDialog, TriggerButton } from "@car-rentals/ui";

type CancelBookingViewProps = {
  what: "trip" | "booking";
  /** What happens to the money. */
  note: string;
  onCancel: () => Promise<void>;
};

export function CancelBookingView({ what, note, onCancel }: CancelBookingViewProps) {
  return (
    <ConfirmDialog
      title={`Cancel this ${what}?`}
      description={`${note} You can't undo this.`}
      confirmLabel={`Cancel ${what}`}
      cancelLabel={`Keep ${what}`}
      tone="danger"
      onConfirm={onCancel}
      trigger={
        <TriggerButton variant="outline" fullWidth>
          Cancel {what}
        </TriggerButton>
      }
    />
  );
}
