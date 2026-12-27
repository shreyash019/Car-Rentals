import type { SupportMessageView } from "@car-rentals/core";
import { Alert, Button, Textarea } from "@car-rentals/ui";
import type { ReplyFormState } from "../hooks/use-reply-form";

/** Messages between a customer and support, oldest first. The reader's own ones are on the right. */
export function ConversationView({ messages }: { messages: SupportMessageView[] }) {
  return (
    <ol aria-label="Messages" className="flex flex-col gap-4">
      {messages.map(({ id, author, text, time, isOwn }) => (
        <li key={id} className={`flex max-w-prose flex-col gap-1 rounded-card border border-border p-4 ${isOwn ? "self-end bg-muted" : "self-start"}`}>
          <p className="text-small text-muted-foreground">
            <strong className="text-foreground">{author}</strong> · {time}
          </p>
          <p className="break-words whitespace-pre-line">{text}</p>
        </li>
      ))}
    </ol>
  );
}

type ReplyFormViewProps = ReplyFormState & { label: string; buttonLabel: string; hint?: string };

export function ReplyFormView({ label, buttonLabel, hint, formRef, field, error, formError, isBusy, onSubmit }: ReplyFormViewProps) {
  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Textarea {...field} label={label} hint={hint} rows={4} error={error} />
      <Button type="submit" loading={isBusy} className="w-full sm:w-auto sm:self-start">
        {buttonLabel}
      </Button>
    </form>
  );
}
