// Dev builds only. Captures the page as it stands, or another page of the site as its server sends it, into a fixture
// (live-site.md, "Capturing a fixture"): a parsed copy of the page, the signed-in gamer taken out (gamer.ts), condensed
// (condense.ts), with the site's CSS that matches it inlined (site-css.ts), and a header saying where and when it came
// from and what it's for. Only what the page shows when it runs is in it, so a dropdown or another tab's content is
// opened first; with a server address, it's that page as the server sent it, before the site's scripts.
import { condense, type CondenseOptions } from './condense';
import { checkNoGamer, readGamer, removeGamer, replaceGamer } from './gamer';
import { trimSiteCss } from './site-css';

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

// The attribute on the site's CSS in a fixture, which setHtml takes out of the markup (test/support/document.ts)
export const siteCssAttribute = 'data-ta-x-site-css';

// Today, as YYYY-MM-DD where the capture is taken
const today = (): string => new Date().toLocaleDateString('en-CA');

// The page's stylesheets' rules, bar ours (the capture panel's, should it have one) and those another site serves,
// which the page can't read
const pageSheets = (page: Document): { sheets: Iterable<CSSRule>[]; unread: string[] } => {
  const sheets: Iterable<CSSRule>[] = [];
  const unread: string[] = [];
  for (const sheet of page.styleSheets) {
    if (sheet.ownerNode instanceof Element && sheet.ownerNode.closest('[class*="ta-x-"]')) {
      continue;
    }
    try {
      sheets.push(sheet.cssRules);
    } catch {
      unread.push(sheet.href ?? 'an inline sheet');
    }
  }
  return { sheets, unread };
};

// A page of the site as its server sends it, with the reader's cookies, as a fetch of ours gets it: from this site
// only, both the address asked for and the one a redirect ends at
export const readServerPage = async (page: Document, address: string): Promise<{ url: string; source: Document }> => {
  const onSite = (href: string): string => {
    const { origin } = new URL(href);
    if (origin !== page.location.origin) {
      throw new Error(`server HTML is read from this site only, not ${origin}`);
    }
    return href;
  };
  const asked = onSite(new URL(address, page.location.href).href);
  const response = await fetch(asked);
  const url = onSite(response.url || asked);
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return { url, source: new DOMParser().parseFromString(await response.text(), 'text/html') };
};

// The page as shown, or with `server`, what readServerPage read: `source` from `url`. The site's CSS and the signed-in
// gamer are read from the page as shown either way
export const capturePage = (
  page: Document,
  { name, note, server, ...options }: CaptureOptions,
  { url, source }: { url: string; source: Document } = { url: page.location.href, source: page }
): Capture => {
  if (!/^[\w.-]+$/.test(name)) {
    throw new Error(`name the file with letters, digits, dots and dashes, not "${name}"`);
  }
  if (!note.trim()) {
    throw new Error("a note is needed: the fixture says what it's for and what was cut");
  }
  const gamer = readGamer(page);
  // The gamer's panel, menus and messages aren't scrubbed, only their id and gamertag (live-site.md)
  if ((gamer.id || gamer.tags.length) && !options.keep?.length) {
    throw new Error('a signed-in page needs a keep list: the parts under test, not the whole page');
  }
  const copy = new DOMParser().parseFromString(source.documentElement.outerHTML, 'text/html');
  const replaced = removeGamer(copy, gamer);
  const body = condense(copy, options);

  const fixture = new DOMParser().parseFromString(`<body>${body}</body>`, 'text/html');
  const { sheets, unread } = pageSheets(page);
  const { css, summary } = trimSiteCss(sheets, fixture, source.body.className);

  const header = [
    `${replaceGamer(url, gamer)}, captured ${today()}${server ? ", as the server sent it (before the site's scripts)" : ''}.`,
    ...note.trim().split('\n'),
    summary + (unread.length ? ` Not readable: ${unread.join(', ')}.` : ''),
    ...(replaced ? ["The signed-in gamer's id and gamertag replaced throughout (0, Gamertag)."] : [])
  ];
  const html =
    `<!--\n${header.map((line) => `  ${line}`).join('\n')}\n-->\n<html>\n  <head>\n` +
    `    <style ${siteCssAttribute}>\n${css}\n    </style>\n  </head>\n  <body>\n    ${body}\n  </body>\n</html>\n`;
  checkNoGamer(html, gamer);
  return { name, html };
};

// Saves the capture to the browser's downloads, as <name>.html
export const downloadCapture = ({ name, html }: Capture): void => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  link.download = `${name}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

// The panel's text fields as options: keep selectors and hidden input names one a line, query parameter names
// comma-separated, rows one a line as `<selector> = <i,j,…>`
export const parseFields = (fields: {
  name: string;
  note: string;
  keep: string;
  rows: string;
  keepHidden: string;
  keepQuery: string;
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
    server: fields.server.trim()
  };
};
