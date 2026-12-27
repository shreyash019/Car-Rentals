import Link from "next/link";
import type { SupportRequestView } from "@car-rentals/core";
import { Badge, Card, EmptyState, buttonVariants } from "@car-rentals/ui";

export function ProblemListView({ problems }: { problems: SupportRequestView[] }) {
  const report = (
    <Link href="/account/problems/new" className={buttonVariants({ className: "self-start" })}>
      Report a problem
    </Link>
  );
  if (problems.length === 0) {
    return <EmptyState title="You haven't reported a problem" description="If something goes wrong, tell us. Our answers appear here." action={report} />;
  }
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {report}
      <ul className="flex flex-col gap-4">
        {problems.map(({ id, topic, state, problem, time }) => (
          <Card key={id} as="li" interactive className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h4">
                <Link href={`/account/problems/${id}`} className="after:absolute after:inset-0">
                  {topic}
                </Link>
              </h2>
              <Badge tone={state.tone}>{state.label}</Badge>
            </div>
            <p className="line-clamp-2 break-words">{problem}</p>
            <p className="text-small text-muted-foreground">{time}</p>
          </Card>
        ))}
      </ul>
    </div>
  );
}
