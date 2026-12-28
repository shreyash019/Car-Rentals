import Link from "next/link";
import type { SupportRequestView } from "@car-rentals/core";
import { Badge, Button, buttonVariants } from "@car-rentals/ui";
import { ConversationView, ReplyFormView } from "@car-rentals/web-kit/views";
import type { ProblemActions } from "../hooks/use-problems";

export function ProblemView({ problem, reply, isClosing, onClose }: ProblemActions & { problem: SupportRequestView }) {
  const { topic, state, bookingId, messages, isOpen } = problem;
  return (
    <section aria-labelledby="topic" className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="topic" className="text-h3">
          {topic}
        </h2>
        <span role="status">
          <Badge tone={state.tone}>{state.label}</Badge>
        </span>
      </div>
      {bookingId && (
        <p>
          About your booking{" "}
          <Link href={`/bookings/${bookingId}`} className="link font-mono">
            {bookingId}
          </Link>
        </p>
      )}
      <ConversationView messages={messages} />
      {isOpen ? (
        <>
          <ReplyFormView {...reply} label="Write back" buttonLabel="Send" />
          <Button variant="outline" onClick={onClose} loading={isClosing} disabled={reply.isBusy} className="w-full sm:w-auto sm:self-start">
            My problem is solved
          </Button>
        </>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p className="text-muted-foreground">This problem is closed.</p>
          <Link href="/account/problems/new" className={buttonVariants({ variant: "outline" })}>
            Report another problem
          </Link>
        </div>
      )}
    </section>
  );
}
