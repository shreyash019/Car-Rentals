import Link from "next/link";
import { Alert, Button, Card, Select, Textarea } from "@car-rentals/ui";
import type { ReportProblemState } from "../hooks/use-report-problem";

export function ReportProblemView({ formRef, bookingId, topics, fields, errors, formError, isBusy, onSubmit }: ReportProblemState) {
  return (
    <Card className="max-w-2xl">
      <form ref={formRef} aria-label="Report a problem" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {bookingId && (
          <p>
            About your booking{" "}
            <Link href={`/bookings/${bookingId}`} className="link font-mono">
              {bookingId}
            </Link>
          </p>
        )}
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Select {...fields.topic} label="What is it about?" options={topics} placeholder="Choose one" error={errors.topic} required />
        <Textarea
          {...fields.text}
          label="What happened?"
          hint="Tell us what went wrong and what you need. Please don't write passwords or card numbers."
          rows={6}
          error={errors.text}
          required
        />
        <Button type="submit" loading={isBusy} className="w-full sm:w-auto sm:self-start">
          Send
        </Button>
      </form>
    </Card>
  );
}
