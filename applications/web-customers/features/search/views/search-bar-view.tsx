import type { ReactNode } from "react";
import { cn } from "@car-rentals/ui";
import type { SearchBarState } from "../hooks/use-search-bar";
import { SearchFormSkeleton } from "./search-form-frame";
import { SearchSummaryView } from "./search-summary-view";

const BOX = "rounded-card border border-border bg-surface p-4 lg:px-6 lg:py-5";

type SearchBarViewProps = Omit<SearchBarState, "onSearch"> & { formId: string; form: ReactNode };

/**
 * Large screens: the form in one line. Smaller screens: after a search, only a summary, so the results are near the top.
 * What comes after it on the page can use `peer-data-editing:`, e.g. to hide old prices.
 */
export function SearchBarView({ where, when, formId, form, ...edit }: SearchBarViewProps) {
  return (
    <div data-editing={(when && edit.isEditing) || undefined} className="peer flex flex-col gap-4">
      {when && (
        <SearchSummaryView {...edit} editLabel="Edit search" formId={formId} className="lg:hidden">
          {where && <span className="block">{where}</span>}
          <span className="block font-normal">{when}</span>
        </SearchSummaryView>
      )}
      <div id={formId} className={cn(BOX, when && !edit.isEditing && "max-lg:hidden")}>
        {form}
      </div>
    </div>
  );
}

/** `fields`: how many fields the form has. */
export function SearchBarSkeleton({ fields }: { fields: 3 | 4 }) {
  return (
    <div className={BOX}>
      <SearchFormSkeleton fields={fields} layout="row" />
    </div>
  );
}
