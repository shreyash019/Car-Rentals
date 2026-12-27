import { useEffect, useRef } from "react";

/** After a failed submit, moves focus to the first field with a problem. Give the ref to the form. */
export function useFocusFirstError(submitCount: number) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (submitCount === 0) return;
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    // A group, such as stars, can't have focus itself.
    (field instanceof HTMLFieldSetElement ? field.querySelector("input") : field)?.focus();
  }, [submitCount]);
  return formRef;
}
