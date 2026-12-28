import type { ReactNode, RefObject } from "react";
import { Button, Skeleton, cn } from "@car-rentals/ui";

type SearchSummaryViewProps = {
  /** The search in a few words. */
  children: ReactNode;
  /** Gets the focus after a search. */
  summaryRef?: RefObject<HTMLParagraphElement | null>;
  /** Name of the button for screen readers. Starts with "Edit". */
  editLabel: string;
  /** Id of the form that the button opens. */
  formId: string;
  isEditing: boolean;
  onToggleEdit: () => void;
  className?: string;
};

/** A finished search in one box, with a button that opens the form again. */
export function SearchSummaryView({ children, summaryRef, editLabel, formId, isEditing, onToggleEdit, className }: SearchSummaryViewProps) {
  return (
    <div className={cn("flex items-center gap-2 rounded-control bg-muted py-1 ps-3 pe-1", className)}>
      <p ref={summaryRef} tabIndex={summaryRef && -1} className="min-w-0 flex-1 scroll-mt-4 text-small font-medium text-balance outline-none">
        {children}
      </p>
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggleEdit}
        aria-label={isEditing ? "Close search" : editLabel}
        aria-expanded={isEditing}
        aria-controls={isEditing ? formId : undefined}
      >
        {isEditing ? "Close" : "Edit"}
      </Button>
    </div>
  );
}

export const SearchSummarySkeleton = () => <Skeleton className="h-11" />;
