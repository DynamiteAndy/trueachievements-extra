// Dev builds only. Trims the site's CSS, read from the page's own stylesheets with the script switched off (capture
// mode), to the rules a condensed fixture's markup matches: what capture.ts inlines into the fixture, and setHtml's
// `styles` option puts on the page, so a spec sees the site's styles with ours (a link's name hidden, a computed
// display). It works on parsed copies, so it runs on the page and in its spec alike. For a fixture a story shows, it
// also keeps the rules our components use, read in a tab with the script running (selectorsForOurs), as a story
// renders them in the fixture and they use the site's classes too.

import { counted } from '@ta-x-lib';

// A sheet's rules and the address its url()s are relative to (the sheet's own, or the page's for an inline one); `href`
// for a linked sheet
export type SiteSheet = { rules: Iterable<CSSRule>; base: string; href?: string };

// Our own stylesheet's marks (its root class, ta-x- classes and ids): in a capture, the script was running
export const ours = /\.trueachievement-extras\b|[.#](js-|mce-)?ta-x-/;

// States a fixture's markup can't be in (hover, focus, a link visited) and pseudo-elements: a selector is matched
// without them, so `.button:hover` stays when there's a `.button`. Structural ones (:first-child, :not()) are kept
const stateOrPseudo =
  /::?(?:-webkit-|-moz-|-ms-)[\w-]+(?:\([^)]*\))?|::[\w-]+(?:\([^)]*\))?|:(?:hover|focus|focus-within|focus-visible|active|visited|link|any-link|target|checked|disabled|enabled|indeterminate|invalid|valid|required|optional|placeholder-shown|read-only|read-write|autofill|before|after|first-letter|first-line)\b/g;

// The theme a selector is for: matched without it, so one capture keeps both themes' rules and a story can switch
const theme = /\[data-theme(?:[~|^$*]?=[^\]]*)?\]/g;

type Counts = { rules: number; kept: number; forOurs: number; unparsed: number; dropped: Set<string> };

// The selectors our components use (selectorsForOurs, read in a tab with the script running), which a rule may match
// besides the fixture's markup
type Match = { fixture: Document; forOurs: ReadonlySet<string> };

// A selector without states and theme, as the fixture's markup is matched
const plainSelector = (selector: string): string =>
  selector.replace(stateOrPseudo, '').replace(theme, '').trim() || '*';

// A style rule's selectors, split at top-level commas only, not those inside :is(...) or :not(...)
const selectorsOf = (rule: CSSStyleRule): string[] =>
  rule.selectorText.split(/,(?![^(]*\))/).map((selector) => selector.trim());

// Whether the selector matches something, or undefined where it can't be parsed
const query = (document: Document, selector: string): boolean | undefined => {
  try {
    return document.querySelector(selector) !== null;
  } catch {
    return undefined;
  }
};

// Whether a selector is kept: it matches the fixture, or (without states and theme, as for the fixture) is one our
// components use
const matches = ({ fixture, forOurs }: Match, selector: string, counts: Counts): boolean => {
  if (ours.test(selector)) {
    throw new Error(`the page has our own stylesheet on it (${selector}): capture it in capture mode, script off`);
  }
  if (query(fixture, selector)) {
    return true;
  }
  const plain = plainSelector(selector);
  const found = query(fixture, plain);
  if (found === undefined) {
    counts.unparsed++;
    return false;
  }
  if (found) {
    return true;
  }
  if (forOurs.has(plain)) {
    counts.forOurs++;
    return true;
  }
  return false;
};

// Every url() in `css` as an address that loads where the fixture is shown: the site's own as a path from its root
// (so a story's server, which passes the site's paths through, serves it), another site's in full
export const rebaseUrls = (css: string, base: string, origin: string): string =>
  css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, _quote: string, address: string) => {
    if (/^(data|blob):/i.test(address) || address.startsWith('#')) {
      return whole;
    }
    let url: URL;
    try {
      url = new URL(address, base);
    } catch {
      return whole;
    }
    return `url("${url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : url.href}")`;
  });

// By shape rather than class, as the rules may come from another window's sheets or a constructed one. A selector is
// needed too: Chrome gives @page an empty selectorText
const isStyleRule = (rule: CSSRule): rule is CSSStyleRule => 'selectorText' in rule && rule.selectorText !== '';
const isGroupRule = (rule: CSSRule): rule is CSSGroupingRule => 'cssRules' in rule;
// At-rules kept whole: the fonts (the site's icon font) and animations its rules name
const keptWhole = /^@(?:-webkit-)?(?:font-face|keyframes)\b/;
// What an at-rule is, for the summary of what was left out (@import, @charset, @page)
const atName = (rule: CSSRule): string => /^@([\w-]+)/.exec(rule.cssText)?.[1] ?? rule.constructor.name;

// The rules kept, each with only the selectors that match, one rule a line (inside an @media, @supports, @container or
// @layer block, indented)
const trim = (match: Match, rules: Iterable<CSSRule>, counts: Counts, indent: string): string[] =>
  [...rules].flatMap((rule): string[] => {
    if (isStyleRule(rule)) {
      counts.rules++;
      const kept = selectorsOf(rule).filter((selector) => matches(match, selector, counts));
      if (!kept.length) {
        return [];
      }
      counts.kept++;
      return [`${indent}${kept.join(', ')} ${rule.cssText.slice(rule.cssText.indexOf('{'))}`];
    }
    if (keptWhole.test(rule.cssText)) {
      return [`${indent}${rule.cssText.replace(/\s*\n\s*/g, ' ')}`];
    }
    if (isGroupRule(rule)) {
      const inner = trim(match, rule.cssRules, counts, `${indent}  `);
      const head = rule.cssText.slice(0, rule.cssText.indexOf('{')).trim();
      return inner.length ? [`${indent}${head} {`, ...inner, `${indent}}`] : [];
    }
    counts.dropped.add(`@${atName(rule)}`);
    return [];
  });

// The <body> class the CSS was read with, on its first line: the site's rules that start at <body> (`body.ta …`)
// match only with it, so setHtml and the stories put it back (siteCssBodyClass)
const bodyClassLine = (bodyClass: string): string => `/* body class: "${bodyClass}" */`;

// The <body> classes a fixture's site CSS was read with, from bodyClassLine
export const siteCssBodyClass = (css: string): string[] => [
  ...new Set(/^\s*\/\* body class: "([^"]*)" \*\//.exec(css)?.[1].split(' ').filter(Boolean))
];

// The site's selectors (without states and theme) that match one of `elements`, our components' elements on a page
// with the script running: what a capture with the script off keeps for them (trimSiteCss's `forOurs`). Each once, in
// sheet order; those that can't be matched left out
export const selectorsForOurs = (sheets: SiteSheet[], elements: Element[]): string[] => {
  const found = new Set<string>();
  const page = elements[0]?.ownerDocument;
  if (!page) {
    return [];
  }
  // One native query per selector rather than a match per element, which is far slower on a page with many rows
  const ofOurs = new Set(elements);
  const walk = (rules: Iterable<CSSRule>): void => {
    for (const rule of rules) {
      if (isStyleRule(rule)) {
        for (const selector of selectorsOf(rule).map(plainSelector)) {
          try {
            if (!found.has(selector) && [...page.querySelectorAll(selector)].some((element) => ofOurs.has(element))) {
              found.add(selector);
            }
          } catch {
            // Can't be matched: left out
          }
        }
      } else if (isGroupRule(rule) && !keptWhole.test(rule.cssText)) {
        walk(rule.cssRules);
      }
    }
  };
  for (const { rules } of sheets) {
    walk(rules);
  }
  return [...found];
};

// The site's CSS for `fixture`, a parsed copy of the condensed markup: every sheet's rules that match it, or use one
// of `forOurs` (selectorsForOurs, for a fixture a story shows), their url()s rebased for `origin` (the site's), with
// the body class first and a count of what was kept
export const trimSiteCss = (
  sheets: SiteSheet[],
  fixture: Document,
  bodyClass: string,
  origin: string,
  forOurs: Iterable<string> = []
): { css: string; summary: string } => {
  fixture.body.className = bodyClass;
  const counts: Counts = { rules: 0, kept: 0, forOurs: 0, unparsed: 0, dropped: new Set() };
  const match = { fixture, forOurs: new Set(forOurs) };
  const lines = sheets.flatMap(({ rules, base }) =>
    trim(match, rules, counts, '').map((line) => rebaseUrls(line, base, origin))
  );
  if (!counts.kept) {
    throw new Error(`none of the page's ${counts.rules} CSS rules match the condensed markup`);
  }

  const summary =
    `Site CSS: the ${counts.kept} of its ${counts.rules} rules that match (both themes), each with only its selectors ` +
    'that match; fonts and animations whole.' +
    (match.forOurs.size ? ` ${counted(counts.forOurs, 'selector')} kept for our components.` : '') +
    (counts.dropped.size ? ` Left out: ${[...counts.dropped].sort().join(', ')}.` : '') +
    (counts.unparsed ? ` ${counted(counts.unparsed, 'selector')} that can't be matched left out.` : '');
  return { css: [bodyClassLine(bodyClass), ...lines].join('\n'), summary };
};
