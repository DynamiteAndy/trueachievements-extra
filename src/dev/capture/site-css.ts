// Dev builds only. Trims the site's CSS, read from the page's own stylesheets with the script switched off (capture
// mode), to the rules a condensed fixture's markup matches: what capture.ts inlines into the fixture, and setHtml's
// `styles` option puts on the page, so a spec sees the site's styles with ours (a link's name hidden, a computed
// display). It works on parsed copies, so it runs on the page and in its spec alike.

// Our own stylesheet's marks (its root class, ta-x- classes and ids): in a capture, the script was running
const ours = /\.trueachievement-extras\b|[.#](js-|mce-)?ta-x-/;

// States a fixture's markup can't be in (hover, focus, a link visited) and pseudo-elements: a selector is matched
// without them, so `.button:hover` stays when there's a `.button`. Structural ones (:first-child, :not()) are kept
const stateOrPseudo =
  /::?(?:-webkit-|-moz-|-ms-)[\w-]+(?:\([^)]*\))?|::[\w-]+(?:\([^)]*\))?|:(?:hover|focus|focus-within|focus-visible|active|visited|link|any-link|target|checked|disabled|enabled|indeterminate|invalid|valid|required|optional|placeholder-shown|read-only|read-write|autofill|before|after|first-letter|first-line)\b/g;

type Counts = { rules: number; kept: number; unparsed: number; dropped: Set<string> };

// Whether the selector matches something, or undefined where it can't be parsed
const query = (document: Document, selector: string): boolean | undefined => {
  try {
    return document.querySelector(selector) !== null;
  } catch {
    return undefined;
  }
};

const matches = (document: Document, selector: string, counts: Counts): boolean => {
  if (ours.test(selector)) {
    throw new Error(`the page has our own stylesheet on it (${selector}): capture it in capture mode, script off`);
  }
  if (query(document, selector)) {
    return true;
  }
  const plain = query(document, selector.replace(stateOrPseudo, '').trim() || '*');
  if (plain === undefined) {
    counts.unparsed++;
  }
  return plain === true;
};

// By shape rather than class, as the rules may come from another window's sheets
const isStyleRule = (rule: CSSRule): rule is CSSStyleRule => 'selectorText' in rule;
const isMediaRule = (rule: CSSRule): rule is CSSMediaRule => 'media' in rule && 'cssRules' in rule;

// The rules kept, each with only the selectors that match, one rule a line (inside an @media, indented)
const trim = (document: Document, rules: Iterable<CSSRule>, counts: Counts, indent: string): string[] =>
  [...rules].flatMap((rule): string[] => {
    if (isStyleRule(rule)) {
      counts.rules++;
      // Split at top-level commas only, not those inside :is(...) or :not(...)
      const selectors = rule.selectorText.split(/,(?![^(]*\))/).map((selector) => selector.trim());
      const kept = selectors.filter((selector) => matches(document, selector, counts));
      if (!kept.length) {
        return [];
      }
      counts.kept++;
      return [`${indent}${kept.join(', ')} ${rule.cssText.slice(rule.cssText.indexOf('{'))}`];
    }
    if (isMediaRule(rule)) {
      const inner = trim(document, rule.cssRules, counts, `${indent}  `);
      return inner.length ? [`${indent}@media ${rule.media.mediaText} {`, ...inner, `${indent}}`] : [];
    }
    // @keyframes, @font-face: nothing a spec reads
    counts.dropped.add(rule.constructor.name.replace(/^CSS|Rule$/g, ''));
    return [];
  });

// The <body> class the CSS was read with, on its first line: the site's rules that start at <body> (`body.ta …`)
// match only with it, so setHtml puts it back (siteCssBodyClass, test/support/fixtures.ts)
export const bodyClassLine = (bodyClass: string): string => `/* body class: "${bodyClass}" */`;

// The site's CSS for `fixture`, a parsed copy of the condensed markup: every sheet's rules (`sheets`) that match it,
// with the body class first and a count of what was kept
export const trimSiteCss = (
  sheets: Iterable<CSSRule>[],
  fixture: Document,
  bodyClass: string
): { css: string; summary: string } => {
  fixture.body.className = bodyClass;
  const counts: Counts = { rules: 0, kept: 0, unparsed: 0, dropped: new Set() };
  const lines = sheets.flatMap((rules) => trim(fixture, rules, counts, ''));
  if (!counts.kept) {
    throw new Error(`none of the page's ${counts.rules} CSS rules match the condensed markup`);
  }

  const summary =
    `Site CSS: the ${counts.kept} of its ${counts.rules} rules that match, each with only its selectors that match.` +
    (counts.dropped.size ? ` Left out: ${[...counts.dropped].sort().join(', ')}.` : '') +
    (counts.unparsed ? ` ${counts.unparsed} selectors that can't be matched left out.` : '');
  return { css: [bodyClassLine(bodyClass), ...lines].join('\n'), summary };
};
