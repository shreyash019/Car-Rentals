import type { BookingDetailsView } from "@car-rentals/core";
import { Alert, Button, Rating, RatingInput, Textarea } from "@car-rentals/ui";
import type { RateTripState } from "../hooks/use-rate-trip";

type RateTripViewProps = RateTripState & { driverName: string };

export function RateTripView({
  driverName,
  formRef,
  stars,
  onStarsChange,
  commentField,
  errors,
  formError,
  isBusy,
  onSubmit,
}: RateTripViewProps) {
  return (
    <section aria-labelledby="rate" className="flex max-w-2xl flex-col gap-4 print:hidden">
      <h2 id="rate" className="text-h3">
        Rate your driver
      </h2>
      <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <RatingInput label={`How was your trip with ${driverName}?`} value={stars} onChange={onStarsChange} error={errors.stars} required />
        <Textarea {...commentField} label="Comment (optional)" rows={3} error={errors.comment} />
        <Button type="submit" loading={isBusy} className="self-start">
          Send rating
        </Button>
      </form>
    </section>
  );
}

export function RatingGivenView({ stars, comment }: NonNullable<BookingDetailsView["rating"]>) {
  return (
    <section aria-labelledby="rate" className="flex max-w-2xl flex-col gap-4 print:hidden">
      <h2 id="rate" className="text-h3">
        Your rating
      </h2>
      <Rating value={stars} />
      {comment && <p className="break-words">{comment}</p>}
    </section>
  );
}
