// Dev builds only. Condenses a page captured from the live site into a fixture's markup, the same way every time
// (capture.md): it sanitises the markup, keeps only the parts under test with their ancestors
// and cuts repeated rows down to the ones picked. It works on a parsed copy of the page (DOMParser), so it runs on the
// page itself (capture.ts) and in its spec alike.

export type CondenseOptions = {
  // The parts under test (CSS selectors); everything else goes, apart from their ancestors. All of the page if empty
  keep?: string[];
  // Repeated rows cut to the ones picked: `selector` matches the rows, `indices` the ones kept (0-based, in page order)
  rows?: { selector: string; indices: number[] }[];
  // Hidden inputs a spec needs, by name; every other hidden input goes
  keepHidden?: string[];
  // Query parameters a spec needs, by name, kept on the links that have them (a sale's buy link keeps `u`, the store
  // address it reads); every other parameter goes
  keepQuery?: string[];
  // Attributes a spec needs as the site wrote them, by name (a postback's onclick, a javascript: link's href, an inline
  // style): kept wherever they are, past the rules that would drop or change them
  keepAttributes?: string[];
};

// Our own class names: ta-x-, and the js- and mce- (TinyMCE) forms of it. Matched by whole class, so a site class
// that only contains the letters (meta-xbox) stays
export const ourClass = /^(js-|mce-)?ta-x-/;

// Attribute values longer than this are dropped (tracking data, inline images, encoded state)
const longValue = 300;

// Shortens a hidden input's long value (the view state) to the input's name, for a fixture and a recorded answer alike.
// Whether it had one
export const shortenLongValue = (input: Element): boolean => {
  const long = (input.getAttribute('value') ?? '').length > longValue;
  if (long) {
    input.setAttribute('value', input.getAttribute('name') ?? '');
  }
  return long;
};

// A data attribute holding a query or address (a=1&b=2, /page?id=3): a ?, & or = with no spaces. Text the site shows
// from one (a progress bar's "TA Ratio = 2.72") has spaces and stays
const queryLike = /^[^\s]*[?&=][^\s]*$/;

// A link's address without its query, bar the parameters named (in the order the link has them)
const withoutQuery = (href: string, keepQuery: string[], keptQuery: Set<string>): string => {
  const at = href.indexOf('?');
  const kept = new URLSearchParams();
  for (const [name, value] of new URLSearchParams(href.slice(at + 1))) {
    if (keepQuery.includes(name)) {
      kept.append(name, value);
      keptQuery.add(name);
    }
  }
  const path = href.slice(0, at);
  return kept.size ? `${path}?${kept}` : path || '#';
};

// The skill's sanitising rules: our own elements, scripts and hidden inputs (bar the named ones, a long value such as
// the view state shortened to the input's name) gone; links and form actions with a query (bar the named
// parameters), which can hold ids (a private message's pmid and gamerid), or a javascript:
// URL made safe; event handlers, query-like data attributes and over-long values gone, bar the attributes named
const sanitise = (root: Element, keepHidden: string[], keepQuery: string[], keepAttributes: string[]): void => {
  root.querySelectorAll('script, noscript').forEach((element) => element.remove());
  const hidden = [...root.querySelectorAll('input[type="hidden"]')];
  const missing = keepHidden.filter((name) => !hidden.some((input) => input.getAttribute('name') === name));
  if (missing.length) {
    throw new Error(`no hidden input is named ${missing.join(', ')}`);
  }
  for (const input of hidden) {
    const name = input.getAttribute('name') ?? '';
    if (!keepHidden.includes(name)) {
      input.remove();
    } else {
      shortenLongValue(input);
    }
  }
  const keptAttributes = new Set<string>();
  for (const element of root.querySelectorAll('[class]')) {
    if ([...element.classList].some((name) => ourClass.test(name))) {
      element.remove();
    }
  }
  const keptQuery = new Set<string>();
  root.querySelectorAll('*').forEach((element) => {
    for (const { name, value } of Array.from(element.attributes)) {
      if (keepAttributes.includes(name)) {
        keptAttributes.add(name);
        continue;
      }
      // A kept parameter can make a link longer than the limit (a store address), so links are checked first
      if (name === 'href' && value.trim().toLowerCase().startsWith('javascript:')) {
        element.setAttribute('href', '#');
      } else if ((name === 'href' || name === 'action') && value.includes('?')) {
        element.setAttribute(name, withoutQuery(value, keepQuery, keptQuery));
      } else if (name.startsWith('on') || value.length > longValue) {
        element.removeAttribute(name);
      } else if (name.startsWith('data-') && queryLike.test(value)) {
        element.removeAttribute(name);
      }
    }
  });
  const unused = keepQuery.filter((name) => !keptQuery.has(name));
  if (unused.length) {
    throw new Error(`no link has a query parameter named ${unused.join(', ')}`);
  }
  const absent = keepAttributes.filter((name) => !keptAttributes.has(name));
  if (absent.length) {
    throw new Error(`no element has an attribute named ${absent.join(', ')}`);
  }
};

// Everything outside the kept parts goes; their ancestors stay, without their other children
const keepOnly = (body: Element, selectors: string[]): void => {
  const kept = selectors.flatMap((selector) => [...body.querySelectorAll(selector)]);
  if (kept.length === 0) {
    throw new Error(`nothing matches ${selectors.join(', ')}`);
  }
  const needed = new Set<Element>();
  for (const element of kept) {
    for (let node: Element | null = element; node && node !== body; node = node.parentElement) {
      needed.add(node);
    }
  }
  const prune = (parent: Element): void => {
    // A copy: removing children from the live list while going through it would skip some
    for (const child of Array.from(parent.children)) {
      if (kept.some((element) => element === child)) {
        continue;
      }
      if (needed.has(child)) {
        prune(child);
      } else {
        child.remove();
      }
    }
    // Text between the elements that went (whitespace, labels) goes too, unless the parent is kept whole
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 3 && !kept.some((element) => element === parent)) {
        node.remove();
      }
    }
  };
  prune(body);
};

// The condensed <body> markup of `document`, a parsed copy of the page, which it changes
export const condense = (
  document: Document,
  { keep = [], rows = [], keepHidden = [], keepQuery = [], keepAttributes = [] }: CondenseOptions
): string => {
  sanitise(document.documentElement, keepHidden, keepQuery, keepAttributes);
  for (const { selector, indices } of rows) {
    const all = [...document.querySelectorAll(selector)];
    const missing = indices.filter((index) => index >= all.length);
    if (missing.length) {
      throw new Error(`${selector} has ${all.length} rows (0 to ${all.length - 1}), so no row ${missing.join(', ')}`);
    }
    all.forEach((row, index) => {
      if (!indices.includes(index)) {
        row.remove();
      }
    });
  }
  if (keep.length) {
    keepOnly(document.body, keep);
  }

  return document.body.innerHTML.trim();
};
