import Link from "next/link";
import type { AdminProblemView } from "@car-rentals/core";
import { Badge, Button, Card } from "@car-rentals/ui";
import { ConversationView, ReplyFormView } from "@car-rentals/web-kit/views";
import type { ProblemActions, ProblemRow } from "../hooks/use-problems";

export function ProblemCardsView({ problems }: { problems: ProblemRow[] }) {
  return (
    <ul className="flex max-w-3xl flex-col gap-4">
      {problems.map(({ id, href, customer, topic, state, problem, time }) => (
        <Card key={id} as="li" interactive className="gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h4">
              <Link href={href} className="after:absolute after:inset-0">
                {customer.name}
              </Link>
            </h2>
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p className="line-clamp-2 break-words">{problem}</p>
          <p className="text-small text-muted-foreground">
            {topic} · {time}
          </p>
        </Card>
      ))}
    </ul>
  );
}

export function ProblemView({ problem, customerHref, bookingHref, answer, isClosing, onClose }: ProblemActions & { problem: AdminProblemView }) {
  const { topic, state, customer, messages, isOpen } = problem;
  return (
    <Card as="section" aria-labelledby="topic" className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="topic" className="text-h3">
          {topic}
        </h2>
        <span role="status">
          <Badge tone={state.tone}>{state.label}</Badge>
        </span>
      </div>
      <p>
        <Link href={customerHref} className="link">
          {customer.name}
        </Link>
        <span className="block text-small break-words text-muted-foreground">
          {customer.phone} · {customer.email}
        </span>
      </p>
      {bookingHref && (
        <Link href={bookingHref} className="link self-start">
          Open the booking
        </Link>
      )}
      <ConversationView messages={messages} />
      {isOpen ? (
        <>
          <ReplyFormView {...answer} label="Answer" buttonLabel="Send answer" hint="The customer gets a message about it." />
          <Button variant="outline" onClick={onClose} loading={isClosing} disabled={answer.isBusy} className="w-full sm:w-auto sm:self-start">
            Close this problem
          </Button>
        </>
      ) : (
        <p className="text-muted-foreground">This problem is closed. The customer can report a new one.</p>
      )}
    </Card>
  );
}
