import type { ReactNode } from "react";
import { EmptyState, SearchIcon } from "@car-rentals/ui";

type SearchStatusProps = {
  status: "PROMPT" | "CHECK" | "LOADING";
  /** Before the first search. */
  title?: string;
  /** What to do before the first search. */
  prompt: string;
  /** Skeleton with the same shape as the results. */
  skeleton: ReactNode;
};

/** What a results page shows before there are results. */
export function SearchStatus(props: SearchStatusProps) {
  switch (props.status) {
    case "PROMPT":
      return <EmptyState icon={<SearchIcon className="size-8" />} title={props.title ?? "Where to?"} description={props.prompt} />;
    case "CHECK":
      return (
        <EmptyState
          role="status"
          icon={<SearchIcon className="size-8" />}
          title="Check your search"
          description="Something is missing, or the time has already passed. Check the details above and search again."
        />
      );
    case "LOADING":
      return (
        <div role="status">
          <span className="sr-only">Loading…</span>
          {props.skeleton}
        </div>
      );
  }
}
