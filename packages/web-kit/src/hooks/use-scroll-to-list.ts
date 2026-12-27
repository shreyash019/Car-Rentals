import { useEffect, useRef } from "react";

/** Goes to the top of the list when its page changes, because the page links are below it. */
export function useScrollToList(page: number) {
  const listRef = useRef<HTMLElement>(null);
  const lastPage = useRef(page);
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    listRef.current?.scrollIntoView();
  }, [page]);
  return listRef;
}
