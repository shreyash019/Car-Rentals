import Link from "next/link";
import type { HistoryEntry } from "../hooks/use-history";

/** Who did what, and what changed. */
export function HistoryView({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ol className="flex max-w-3xl flex-col divide-y divide-border">
      {entries.map(({ id, action, subject, href, admin, time, reason, changes }) => (
        <li key={id} className="flex flex-col gap-1 py-4">
          <p>
            <strong>{action}</strong> ·{" "}
            <Link href={href} className="link">
              {subject}
            </Link>
          </p>
          {reason && <p className="break-words">{reason}</p>}
          {changes.length > 0 && (
            <ul className="flex flex-col gap-1">
              {changes.map((change) => (
                <li key={change.id} className="break-words">
                  {change.label}: {change.from} → <strong>{change.to}</strong>
                </li>
              ))}
            </ul>
          )}
          <p className="text-small text-muted-foreground">
            {admin} · {time}
          </p>
        </li>
      ))}
    </ol>
  );
}
