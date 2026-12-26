import { useEffect, useRef } from "react";

/** After a failed submit, moves focus to the first field with a problem. Give the ref to the form. */
export function useFocusFirstError(submitCount: number) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (submitCount > 0) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitCount]);
  return formRef;
}
