import Link from "next/link";
import type { SupportRequestView } from "@car-rentals/core";
import { Badge, EmptyState, buttonVariants } from "@car-rentals/ui";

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
      <ul className="-mx-3 divide-y divide-border border-y border-border">
        {problems.map(({ id, topic, state, problem, time }) => (
          <li key={id} className="relative flex flex-col gap-1 px-3 py-4 hover:bg-muted/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-body font-semibold">
                <Link href={`/account/problems/${id}`} className="after:absolute after:inset-0">
                  {topic}
                </Link>
              </h2>
              <Badge tone={state.tone}>{state.label}</Badge>
            </div>
            <p className="line-clamp-2 break-words">{problem}</p>
            <p className="text-small text-muted-foreground">{time}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
