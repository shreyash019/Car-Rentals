"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Opens the form of a finished search again. After a new search, the focus goes to the summary, because the form disappears.
 * `search`: changes with every new search.
 */
export function useEditSearch(search: string) {
  const [isEditing, setIsEditing] = useState(false);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const hasSearched = useRef(false);

  useEffect(() => {
    // After the very first search, the summary appears only when the link has changed.
    if (!hasSearched.current || !summaryRef.current) return;
    hasSearched.current = false;
    summaryRef.current.focus();
  }, [isEditing, search]);

  return {
    summaryRef,
    isEditing,
    onToggleEdit: () => setIsEditing(!isEditing),
    onSearch() {
      hasSearched.current = true;
      setIsEditing(false);
    },
  };
}
