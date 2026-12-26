import type { ReactNode } from "react";
import { EmptyState, SearchIcon } from "@car-rentals/ui";
import type { LoadError as LoadErrorState } from "@/lib/loadable";
import { LoadError } from "./load-error";

type SearchStatusProps = ({ status: "PROMPT" | "CHECK" | "LOADING" } | LoadErrorState) & {
  /** What to do before the first search. */
  prompt: string;
  /** Skeleton with the same shape as the results. */
  skeleton: ReactNode;
};

/** Everything a results page can show apart from results. */
export function SearchStatus(props: SearchStatusProps) {
  switch (props.status) {
    case "PROMPT":
      return <EmptyState icon={<SearchIcon className="size-8" />} title="Where to?" description={props.prompt} />;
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
    case "ERROR":
      return <LoadError title="We couldn't load the results" {...props} />;
  }
}
