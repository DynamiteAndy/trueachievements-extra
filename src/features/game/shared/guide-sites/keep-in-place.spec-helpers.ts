// The page's scrolling when an element moves (happy-dom has no layout): the element matching the selector is at
// `before` from the top of the screen when first measured, and at `after` from then on
export const movesFrom = (selector: string, before: number, after: number) => {
  let measured = false;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    // Anything else at the top, as happy-dom has every element
    if (!this.matches(selector)) {
      return DOMRect.fromRect({});
    }

    const top = measured ? after : before;
    measured = true;
    return DOMRect.fromRect({ y: top });
  });
  return vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
};
