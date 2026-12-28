import Link from "next/link";
import { Badge, Card } from "@car-rentals/ui";
import type { PaperOverviewState } from "../hooks/use-paper-overview";

export function PaperOverviewView({ groups }: Pick<PaperOverviewState, "groups">) {
  return groups.map(({ title, items }) => (
    <section key={title} aria-label={`Papers: ${title}`} className="flex flex-col gap-4">
      <h2>{title}</h2>
      <ul className="flex flex-col gap-3">
        {items.map(({ href, name, state, waitingFor, papers }) => (
          <Card key={href} as="li" interactive padding="sm" className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3>
                <Link href={href} className="after:absolute after:inset-0">
                  {name}
                </Link>
              </h3>
              <Badge tone={state.tone}>{state.label}</Badge>
            </div>
            {waitingFor && <p className="text-small font-medium">{waitingFor}</p>}
            <ul className="text-small text-muted-foreground">
              {papers.map(({ kind, label, file }) => (
                <li key={kind}>
                  {label}: {file ? file.name : "missing"}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </ul>
    </section>
  ));
}
