// Dev builds only. Captures the page as it stands, or another page of the site as its server sends it, into a fixture
// (capture.md): a parsed copy of the page, the signed-in gamer taken out (gamer.ts), condensed
// (condense.ts), with the site's CSS that matches it inlined (site-css.ts), and a header saying where and when it came
// from and what it's for. Only what the page shows when it runs is in it, so a dropdown or another tab's content is
// opened first; with a server address, it's that page as the server sent it, before the site's scripts. For a fixture
// a story shows, the site CSS also keeps the rules our components use: read first in a tab of the same page with the
// script running (capture mode, script not off), which leaves them for the capture, taken as ever with the script off,
// as ours changes the live page and the server's copy isn't what the site's scripts make of it.
import { fetchAskingAgain } from '@ta-x-fetch';
import { counted } from '@ta-x-lib';

import { runningAttribute, scriptOffMark } from '../../claim-page';

import { condense, type CondenseOptions } from './condense';
import { blankGamer, checkNoGamer, readGamer, removeGamer, replaceGamer, standInGamers } from './gamer';
import { pictureSizes, standInPictures, standInSheets } from './pictures';
import { loremProse, proseLine } from './prose';
import { ours, selectorsForOurs, trimSiteCss, type SiteSheet } from './site-css';

export type CaptureOptions = CondenseOptions & {
  // The file's name, without .html
  name: string;
  // What the fixture is for, and what was cut: the rest of the header comment
  note: string;
  // An address on the site (this page's, or another's, such as its ?sbonly=1 side column) to capture as the server
  // sends it, before the site's scripts change it: what a feature that fetches the page reads. Empty for the page as
  // shown
  server?: string;
};

export type Capture = { name: string; html: string };

// What readServerPage read, with the CSS of the page it came from
export type ServerPage = { url: string; source: Document; sheets?: SiteSheet[]; unread?: string[] };

// The attribute on the site's CSS in a fixture, which setHtml takes out of the markup (test/support/document.ts)
export const siteCssAttribute = 'data-ta-x-site-css';

// Whether a copy of the script runs on the page (capture mode beside it), rather than none (script off)
export const scriptRunning = (page: Document): boolean => {
  const running = page.documentElement.getAttribute(runningAttribute);
  return running !== null && running !== scriptOffMark;
};

// The page's landmarks, always the site's: none of our components is one
const siteLandmarks = new Set(['HTML', 'BODY', 'HEADER', 'NAV', 'MAIN', 'ASIDE', 'FOOTER']);

// The classes we add to the site's own elements (by addClasses, classList.add and classList.toggle across src), which
// leave them the site's. A class added to a site element goes here too, or that element and all in it count as ours
// (capture.spec.ts lists every such call in src, so a new one fails a spec until it's listed there and its classes
// here; className and setAttribute('class') writes aren't read)
export const siteTags = new Set([
  'ta-x-hide',
  'ta-x-staff',
  'ta-x-sale-ad-free',
  'ta-x-sale-skip-off-screen',
  'ta-x-sticky-header',
  'ta-x-sticky-header-fit-menu',
  'ta-x-sticky-header-fit-menu-measuring',
  'ta-x-sticky-header-fit-menu-scrolls',
  'ta-x-y-show',
  'ta-x-y-hide',
  'ta-x-y-hide-no-transition',
  'ta-x-sticky-under-header',
  'ta-x-sticky-under-header-stuck',
  'ta-x-sticky-under-header-at-end',
  'ta-x-sticky-under-header-keep-height',
  'ta-x-leaderboard-links',
  'ta-x-achievement-groups',
  'ta-x-hoverable-paragraphs',
  'ta-x-image-selector',
  'ta-x-sticky-toolbar',
  'ta-x-sticky-page-history',
  'ta-x-move-buttons-to-left',
  'ta-x-manage-action-buttons-row',
  'ta-x-text-color-no-color',
  'js-ta-x-source-code-button',
  'ta-x-source-code-button',
  'js-ta-x-theme-toggle',
  'ta-x-theme-toggle'
]);

// The site's own classes we add to its elements (a games list row's green, rows restriped even and odd, a button,
// an information panel, no-aside). A page has them there only once our code has run, so the site rules needing them
// are read in the tab with the script running too, from the elements that have them (capture.spec.ts checks every call
// adding a site class to a site element names its classes here)
export const siteClassesWeAdd = new Set(['green', 'even', 'odd', 'button', 'informationpanel', 'no-aside']);

// Whether a selector needs one of siteClassesWeAdd
const needsClassWeAdd = (selector: string): boolean =>
  [...siteClassesWeAdd].some((name) => new RegExp(`\\.${name}(?![\\w-])`).test(selector));

// The site's elements with a class we may have added and what's in them (a green row's cells), bar the capture panel's
const elementsWithClassWeAdd = (page: Document): Element[] => {
  const withClass = [...siteClassesWeAdd].map((name) => `.${name}`).join(', ');
  return [...page.querySelectorAll(`${withClass}, :is(${withClass}) *`)].filter(
    (element) => !element.closest('[class*="ta-x-capture"]')
  );
};

// An element we made: a class of ours that isn't one we tag site elements with, whatever site classes it also has (our
// toast's jq-toast-wrap, the settings wrench's gamer-page). A site element we only tag stays the site's along with
// what's in it, and so does a landmark (the header, whatever it is given)
export const madeByUs = (element: Element): boolean =>
  !siteLandmarks.has(element.tagName) &&
  [...element.classList].some((name) => /^(js-|mce-)?ta-x-/.test(name) && !siteTags.has(name));

// Our components' elements on the live page, each once (every element in one we made), bar the capture panel's
const ourElements = (page: Document): Element[] => {
  const found = new Set<Element>();
  for (const root of page.querySelectorAll('[class*="ta-x-"]')) {
    if (found.has(root) || !madeByUs(root)) {
      continue;
    }
    found.add(root);
    for (const element of root.querySelectorAll('*')) {
      found.add(element);
    }
  }
  return [...found].filter((element) => !element.closest('[class*="ta-x-capture"]'));
};

// A sheet of ours: its rules name our root class or classes
const isOurs = (rules: CSSRuleList): boolean =>
  [...rules].some((rule) => 'selectorText' in rule && ours.test(String(rule.selectorText)));

// Where a tab with the script running leaves the selectors our components use, for the capture in a tab with it off
// (localStorage, which the site's tabs share): for the page it was read on, for an hour
export const forOursKey = 'ta-x-capture-ours';
const forOursLife = 60 * 60 * 1000;
type ForOurs = { page: string; at: number; selectors: string[] };

// The page a capture is of, for matching what one tab leaves another
const pageOf = (page: Document): string => page.location.pathname;

// With the script running: the site's selectors our components on the page use, left for the capture, added to those
// an earlier read of the page left within the hour, so states shown one after another (a section, then its form) are
// all kept. Returns how many are left in all
export const leaveSelectorsForOurs = (page: Document): number => {
  const elements = ourElements(page);
  if (!elements.length) {
    throw new Error("none of our components are on the page yet: wait for them, or open the one you're capturing");
  }
  const { sheets } = pageSheets(page, true);
  const selectors = [
    ...new Set([
      ...selectorsLeftForOurs(page),
      ...selectorsForOurs(sheets, elements),
      ...selectorsForOurs(sheets, elementsWithClassWeAdd(page)).filter(needsClassWeAdd)
    ])
  ];
  const left: ForOurs = { page: pageOf(page), at: Date.now(), selectors };
  localStorage.setItem(forOursKey, JSON.stringify(left));
  return selectors.length;
};

// What leaveSelectorsForOurs left for this page within the hour; nothing otherwise. Left in place, for runCapture to
// take away once a capture used it
export const selectorsLeftForOurs = (page: Document): string[] => {
  let left: ForOurs | undefined;
  try {
    left = JSON.parse(localStorage.getItem(forOursKey) ?? 'null') as ForOurs | undefined;
  } catch {
    left = undefined;
  }
  if (!left || left.page !== pageOf(page) || Date.now() - left.at > forOursLife) {
    return [];
  }
  return left.selectors;
};

// A downloaded file's name: letters, digits, dots and dashes only
export const checkFileName = (name: string): void => {
  if (!/^[\w.-]+$/.test(name)) {
    throw new Error(`name the file with letters, digits, dots and dashes, not "${name}"`);
  }
};

// Today, as YYYY-MM-DD where the capture is taken
const today = (): string => new Date().toLocaleDateString('en-CA');

// The page's stylesheets' rules, bar ours (the capture panel's, should it have one) and those another site serves,
// which the page can't read
const pageSheets = (page: Document, skipOurs: boolean): { sheets: SiteSheet[]; unread: string[] } => {
  const sheets: SiteSheet[] = [];
  const unread: string[] = [];
  for (const sheet of page.styleSheets) {
    if (sheet.ownerNode instanceof Element && sheet.ownerNode.closest('[class*="ta-x-"]')) {
      continue;
    }
    try {
      if (skipOurs && isOurs(sheet.cssRules)) {
        continue;
      }
      sheets.push({ rules: sheet.cssRules, base: sheet.href ?? page.location.href, href: sheet.href ?? undefined });
    } catch {
      unread.push(sheet.href ?? 'an inline sheet');
    }
  }
  return { sheets, unread };
};

// The CSS of a page read from its server, as the page itself has it (its linked sheets, fetched from this site, and
// its inline ones, in page order), not the CSS of the page the capture runs on, which may be another page type's.
// Nothing when it has no CSS of its own (a ?sbonly=1 side column, read for the page it's on)
const serverSheets = async (
  page: Document,
  url: string,
  source: Document
): Promise<{ sheets: SiteSheet[]; unread: string[] } | undefined> => {
  const owners = [...source.querySelectorAll('link[rel~="stylesheet"][href], style')];
  if (!owners.length) {
    return undefined;
  }
  const sheets: SiteSheet[] = [];
  const unread: string[] = [];
  for (const owner of owners) {
    const href = owner instanceof HTMLLinkElement ? new URL(owner.getAttribute('href')!, url).href : undefined;
    let text = owner.textContent ?? '';
    if (href) {
      const response = new URL(href).origin === page.location.origin ? await fetch(href) : undefined;
      if (!response?.ok) {
        unread.push(href);
        continue;
      }
      text = await response.text();
    }
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    sheets.push({ rules: sheet.cssRules, base: href ?? url, href });
  }
  return { sheets, unread };
};

// A page of the site as its server sends it, with the reader's cookies, as a fetch of ours gets it: from this site
// only, both the address asked for and the one a redirect ends at; with its own CSS
export const readServerPage = async (page: Document, address: string): Promise<ServerPage> => {
  const onSite = (href: string): string => {
    const { origin } = new URL(href);
    if (origin !== page.location.origin) {
      throw new Error(`server HTML is read from this site only, not ${origin}`);
    }
    return href;
  };
  const asked = onSite(new URL(address, page.location.href).href);
  // Cloudflare's check often lets the next request through, so it's asked again once
  const response = await fetchAskingAgain(asked);
  const url = onSite(response.url || asked);
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  const source = new DOMParser().parseFromString(await response.text(), 'text/html');
  return { url, source, ...(await serverSheets(page, url, source)) };
};

// The page as shown, or with `server`, what readServerPage read: `source` from `url`, with its own CSS where it has
// some, and the rules that use `forOurs` (selectorsLeftForOurs) too. The signed-in gamer is read from the page as shown
export const capturePage = (
  page: Document,
  { name, note, server, ...options }: CaptureOptions,
  read: ServerPage = { url: page.location.href, source: page },
  forOurs: string[] = []
): Capture => {
  const { url, source } = read;
  checkFileName(name);
  if (!note.trim()) {
    throw new Error("a note is needed: the fixture says what it's for and what was cut");
  }
  // The live page has our changes in it, which the sanitiser can't undo
  if (scriptRunning(page)) {
    throw new Error('with the script running, only the CSS our components use is read: capture in a tab with it off');
  }
  const gamer = readGamer(page);
  // Only the gamer's id, gamertag, panel, scores, badges and picture are taken out: their menus and messages stay
  // (live-site.md)
  if ((gamer.id || gamer.tags.length) && !options.keep?.length) {
    throw new Error('a signed-in page needs a keep list: the parts under test, not the whole page');
  }
  const copy = new DOMParser().parseFromString(source.documentElement.outerHTML, 'text/html');
  const replaced = removeGamer(copy, gamer);
  const blanked = (gamer.id || gamer.tags.length) && blankGamer(copy);
  const others = standInGamers(copy);
  const prose = loremProse(copy);
  // For a story, which fetches them; a spec's capture keeps them, as features read some (the walkthrough preview's)
  const pictures = forOurs.length ? standInPictures(copy, pictureSizes(source)) : 0;
  const body = condense(copy, options);
  const passagesKept = prose.filter((passage) => copy.body.contains(passage)).length;

  const fixture = new DOMParser().parseFromString(`<body>${body}</body>`, 'text/html');
  // The fetched page's own CSS and body class; the page as shown's for one without (a side column, read for this page)
  const own = read.sheets ? { sheets: read.sheets, unread: read.unread ?? [] } : undefined;
  const { sheets, unread } = own ?? pageSheets(page, false);
  const bodyClass = (own ? source : page).body.className;
  const { origin } = page.location;
  const trimmed = trimSiteCss(sheets, fixture, bodyClass, origin, forOurs);
  const { summary } = trimmed;
  const css = forOurs.length ? standInSheets(trimmed.css) : trimmed.css;

  const header = [
    `${replaceGamer(url, gamer)}, captured ${today()}${server ? ", as the server sent it (before the site's scripts)" : ''}.`,
    ...note.trim().split('\n'),
    ...(forOurs.length
      ? [
          `For a story: CSS kept for our components too, by the ${counted(forOurs.length, 'site selector')} they use, read in a tab` +
            ' with the script running.'
        ]
      : []),
    summary + (unread.length ? ` Not readable: ${unread.join(', ')}.` : ''),
    ...(replaced ? ["The signed-in gamer's id and gamertag replaced throughout (0, Gamertag)."] : []),
    ...(blanked
      ? ["The signed-in gamer's panel emptied, their scores set to 0, their badges and picture left out."]
      : []),
    ...(others.gamers > 1 ? [`Other gamers given stand-ins throughout (Gamer 1 to Gamer ${others.gamers}).`] : []),
    ...(others.gamers === 1 ? ['Another gamer given a stand-in throughout (Gamer 1).'] : []),
    ...(others.signatures ? ['Forum signatures replaced with "Signature".'] : []),
    ...(passagesKept ? [proseLine(passagesKept)] : []),
    ...(others.pictures ? ["Gamers' pictures replaced with the site's placeholder."] : []),
    ...(pictures ? ["Game, achievement and article pictures replaced with the site's placeholder."] : []),
    ...(options.keepAttributes?.length
      ? [`Attributes kept as the site wrote them: ${options.keepAttributes.join(', ')}.`]
      : [])
  ];
  const html =
    `<!--\n${header.map((line) => `  ${line}`).join('\n')}\n-->\n<html>\n  <head>\n` +
    `    <style ${siteCssAttribute}>\n${css}\n    </style>\n  </head>\n  <body>\n    ${body}\n  </body>\n</html>\n`;
  checkNoGamer(html, gamer);
  return { name, html };
};

const download = (file: string, text: string, type: string): void => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

// Saves the capture to the browser's downloads, as <name>.html
export const downloadCapture = ({ name, html }: Capture): void => download(`${name}.html`, html, 'text/html');

// Saves text to the browser's downloads (the response recorder's)
export const downloadText = download;

// The panel's text fields as options: keep selectors and hidden input names one a line, query parameter names
// comma-separated, rows one a line as `<selector> = <i,j,…>`
export const parseFields = (fields: {
  name: string;
  note: string;
  keep: string;
  rows: string;
  keepHidden: string;
  keepQuery: string;
  keepAttributes?: string;
  server: string;
}): CaptureOptions => {
  const lines = (text: string): string[] =>
    text
      .split(/[\n,]/)
      .map((line) => line.trim())
      .filter(Boolean);
  const rows = fields.rows
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.lastIndexOf('=');
      const indices = line
        .slice(at + 1)
        .split(',')
        .map((index) => index.trim());
      // Without the "=", or with an index that isn't a whole number, the cut would quietly match nothing
      if (at < 1 || indices.some((index) => !/^\d+$/.test(index))) {
        throw new Error(`rows take "<selector> = <i,j,…>", not "${line}"`);
      }
      return { selector: line.slice(0, at).trim(), indices: indices.map(Number) };
    });
  return {
    name: fields.name.trim(),
    note: fields.note,
    keep: fields.keep
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    rows,
    keepHidden: lines(fields.keepHidden),
    keepQuery: lines(fields.keepQuery),
    keepAttributes: lines(fields.keepAttributes ?? ''),
    server: fields.server.trim()
  };
};
