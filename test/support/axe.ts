import { testStylesAttribute } from './document';

// axe-core's accessibility checks (the ones Storybook's a11y addon runs) on part of the page: the WCAG 2.x A and AA
// rules, bar colour contrast, which needs layout and rendering happy-dom doesn't do. Page-wide rules (a <title>, a
// lang) don't apply to a part. Load the page with setHtml's `styles` so what CSS hides counts: a link whose only text
// a rule hides has no name. Imported when first used, as axe is large and few specs need it.
export type Violation = { rule: string; elements: string[] };

// What the site's own page already fails, by rule, element by element (siteViolations)
export type SiteViolations = Map<string, Set<Element>>;

const run = async (part: Element): Promise<{ rule: string; nodes: { element: Element; target: string }[] }[]> => {
  const { default: axe } = await import('axe-core');
  const { violations } = await axe.run(part, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    rules: { 'color-contrast': { enabled: false } },
    resultTypes: ['violations'],
    elementRef: true
  });

  return violations.map(({ id, nodes }) => ({
    rule: id,
    nodes: nodes.map(({ element, target }) => ({ element: element as Element, target: target.join(' ') }))
  }));
};

// The violations in `part`. With `except` (siteViolations, taken before our code ran), only what our code added: the
// site's own failures, on the same elements for the same rule, are left out
export const accessibilityViolations = async (
  part: Element,
  opts?: { except?: SiteViolations }
): Promise<Violation[]> =>
  (await run(part))
    .map(({ rule, nodes }) => ({
      rule,
      elements: nodes.filter(({ element }) => !opts?.except?.get(rule)?.has(element)).map(({ target }) => target)
    }))
    .filter(({ elements }) => elements.length > 0);

// What `part` fails on the site's own page: its markup and the site's CSS, without our stylesheet. Take
// it after setHtml(…, { styles: true }) and before our code runs, then pass it as accessibilityViolations' `except`,
// for a check on the site's markup our code changes (a rule of ours hiding the site's label), where a fault the site
// already had would otherwise fail the spec
export const siteViolations = async (part: Element): Promise<SiteViolations> => {
  const ours = document.head.querySelector(`[${testStylesAttribute}="ours"]`);
  const next = ours?.nextSibling ?? null;
  ours?.remove();
  try {
    return new Map(
      (await run(part)).map(({ rule, nodes }) => [rule, new Set(nodes.map(({ element }) => element))] as const)
    );
  } finally {
    if (ours) {
      document.head.insertBefore(ours, next);
    }
  }
};
