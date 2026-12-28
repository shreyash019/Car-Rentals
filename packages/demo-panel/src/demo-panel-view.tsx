import { Button, Drawer, Select, Switch, TriggerButton } from "@car-rentals/ui";
import { CAR_RETURN_OPTIONS, DRIVER_OPTIONS, PAYMENT_OPTIONS, TRIP_END_OPTIONS, type DemoPanelState } from "./use-demo-panel";

/** Note at the end of every page, below the footer, with a button that opens the demo controls. */
export function DemoPanelView({ panel }: { panel?: DemoPanelState }) {
  return (
    <aside aria-label="Demo" className="tone-warning-subtle relative print:hidden">
      <div className="page-container flex min-h-10 items-center justify-between gap-4 py-1 text-caption sm:justify-start">
        {/* On the left, because messages come up on the right. */}
        <p>Demo: sample data, no real bookings or payments.</p>
        <Drawer
          title="Demo controls"
          description="Changes apply at once, in every open tab."
          trigger={
            <TriggerButton variant="outline" size="sm" isDisabled={!panel} className="shrink-0">
              Demo controls
            </TriggerButton>
          }
        >
          {panel && <DemoControlsForm {...panel} />}
        </Drawer>
      </div>
    </aside>
  );
}

function DemoControlsForm({
  settings,
  userId,
  userOptions,
  onChooseUser,
  bookingOptions,
  bookingId,
  driverCanCancel,
  onDriverCancels,
  customerCanMiss,
  onCustomerMisses,
  licenceState,
  canReviewLicence,
  onReviewLicence,
  checkOptions,
  checkId,
  onChooseCheck,
  onReview,
  onChooseBooking,
  onChangeSettings,
  onPaymentResult,
  onDriversAnswer,
  canSendRequest,
  onSendRequest,
  onTripEnd,
  onCarReturn,
  onAdvance,
  onReset,
}: DemoPanelState) {
  return (
    <div className="flex flex-col gap-6">
      <Select
        label="Use the site as"
        hint="A quick way to switch sample users."
        options={userOptions}
        value={userId}
        onChange={(e) => onChooseUser(e.target.value)}
      />
      <Select
        label="Payment result"
        options={PAYMENT_OPTIONS}
        value={settings.paymentResult}
        onChange={(e) => onPaymentResult(e.target.value)}
      />
      <div className="flex flex-col gap-3">
        <Select
          label="Cab requests"
          hint="To answer yourself, choose to wait. Then use the site as the driver, who has 60 seconds."
          options={DRIVER_OPTIONS}
          value={settings.driversAnswer}
          onChange={(e) => onDriversAnswer(e.target.value)}
        />
        <Button variant="secondary" onClick={onSendRequest} disabled={!canSendRequest}>
          Send a trip request
        </Button>
        <p className="text-small text-muted-foreground">It goes to the driver who is logged in, online and free.</p>
      </div>
      <Select
        label="Hourly trips end"
        hint="In the driver pages, the driver types the km."
        options={TRIP_END_OPTIONS}
        value={settings.tripEnd}
        onChange={(e) => onTripEnd(e.target.value)}
      />
      <Select
        label="Self-drive cars come back"
        hint="Only for steps you skip here. At the centre desk, staff type the real result."
        options={CAR_RETURN_OPTIONS}
        value={settings.carReturn}
        onChange={(e) => onCarReturn(e.target.value)}
      />
      <div className="flex flex-col items-start gap-4">
        <Switch
          label="Slow network"
          description="Every request takes 3 seconds."
          checked={settings.slowNetwork}
          onChange={(e) => onChangeSettings({ slowNetwork: e.target.checked })}
        />
        <Switch
          label="No driver found"
          description="Cab searches and hourly bookings end without a driver."
          checked={settings.noDriverFound}
          onChange={(e) => onChangeSettings({ noDriverFound: e.target.checked })}
        />
        <Switch
          label="Car taken during checkout"
          description="The car is gone when the customer pays."
          checked={settings.carTakenDuringCheckout}
          onChange={(e) => onChangeSettings({ carTakenDuringCheckout: e.target.checked })}
        />
      </div>
      <div className="flex flex-col gap-3">
        <Select
          label="Move a booking to its next state"
          options={bookingOptions}
          value={bookingId}
          onChange={(e) => onChooseBooking(e.target.value)}
          disabled={bookingOptions.length === 0}
        />
        <Button variant="secondary" onClick={onAdvance} disabled={!bookingId}>
          Move forward
        </Button>
        <Button variant="outline" onClick={onDriverCancels} disabled={!driverCanCancel}>
          Driver cancels
        </Button>
        <Button variant="outline" onClick={onCustomerMisses} disabled={!customerCanMiss}>
          Customer never collects the car
        </Button>
      </div>
      <div role="group" aria-label="Driving licence" className="flex flex-col gap-3">
        <p>
          Driving licence of this customer: <strong>{licenceState}</strong>
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => onReviewLicence(true)} disabled={!canReviewLicence}>
            Approve
          </Button>
          <Button variant="outline" onClick={() => onReviewLicence(false)} disabled={!canReviewLicence}>
            Reject
          </Button>
        </div>
      </div>
      <div role="group" aria-label="Partners, drivers and cars" className="flex flex-col gap-3">
        <Select
          label="Partner, driver or car to check"
          hint={checkOptions.length === 0 ? "Nothing waits for a check." : "The newest is first."}
          options={checkOptions}
          value={checkId}
          onChange={(e) => onChooseCheck(e.target.value)}
          disabled={checkOptions.length === 0}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => onReview(true)} disabled={!checkId}>
            Check passed
          </Button>
          <Button variant="outline" onClick={() => onReview(false)} disabled={!checkId}>
            Check failed
          </Button>
        </div>
      </div>
      <Button variant="danger" onClick={onReset}>
        Reset sample data
      </Button>
    </div>
  );
}
