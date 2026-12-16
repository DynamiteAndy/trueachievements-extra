import { useLayoutEffect, useRef } from 'preact/hooks';

// Keeps an element where it is on screen across a change: the browser's scroll anchoring otherwise picks something
// else to hold still as a copied review or guide is swapped for one of another height, and the page jumps. keep() notes
// where the element is, before the change; after it, the page scrolls by however far the element moved
export const useKeptInPlace = () => {
  const keptRef = useRef<{ element: Element; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!keptRef.current) {
      return;
    }

    const { element, top } = keptRef.current;
    keptRef.current = null;
    window.scrollBy(0, element.getBoundingClientRect().top - top);
  });

  return (element: Element | null): void => {
    keptRef.current = element && { element, top: element.getBoundingClientRect().top };
  };
};
