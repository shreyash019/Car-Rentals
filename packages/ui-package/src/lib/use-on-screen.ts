import { useEffect, useRef, useState } from "react";

type Options = {
  /** How far outside the screen it already counts, e.g. "400px". */
  margin?: string;
  /** Stay true after the first time. */
  once?: boolean;
};

/** Is this element on the screen? Without IntersectionObserver (old browsers, tests) the answer is always yes. */
export function useOnScreen<T extends Element>({ margin = "0px", once = false }: Options = {}) {
  const ref = useRef<T>(null);
  const [isOnScreen, setIsOnScreen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = setTimeout(() => setIsOnScreen(true));
      return () => clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isVisible = entry?.isIntersecting ?? false;
        setIsOnScreen(isVisible);
        if (isVisible && once) observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [margin, once]);
  return { ref, isOnScreen };
}
