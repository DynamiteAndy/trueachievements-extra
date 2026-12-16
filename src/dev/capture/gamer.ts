// Dev builds only. Takes the signed-in gamer out of a capture (capture.ts): their id and gamertag, read from the page,
// are replaced everywhere in the copy (links, the avatar's alt text, the progress image's address, the header's menus),
// and a capture still holding either is refused, so a new place the site shows them can't reach a fixture unnoticed.

export type Gamer = { id?: string; tags: string[] };

// What they become in a fixture
export const placeholderId = '0';
export const placeholderTag = 'Gamertag';

// Where the gamertag read from a page with the header is kept for the tab, as a page without one (the walkthrough
// image upload window, a popup) still shows it, in its images' "uploaded by" titles. A popup starts with a copy of its
// opener's sessionStorage
export const rememberedGamerKey = 'ta-x-capture-gamertag';

// The gamertag as the header's link to the gamer's page has it, from this page or, signed in (`id`), its opener or the
// tab's earlier pages
const rawGamertag = (page: Document, id: string | undefined): string | undefined => {
  const fromHeader = (doc: Document): string | undefined =>
    doc.querySelector('header a[href^="/gamer/"]')?.getAttribute('href')?.split('/')[2] || undefined;
  const here = fromHeader(page);
  if (here) {
    sessionStorage.setItem(rememberedGamerKey, here);
    return here;
  }
  if (!id) {
    return undefined;
  }
  let opener: Document | undefined;
  try {
    opener = (page.defaultView?.opener as Window | null)?.document;
  } catch {
    // Another site's window
  }
  return (opener && fromHeader(opener)) || sessionStorage.getItem(rememberedGamerKey) || undefined;
};

// The signed-in gamer: the id from the site's GamerID cookie, the gamertag from the header's link to their page, in
// each form the site writes it (as in the link, with its spaces, without them, encoded). Signed out, there's neither.
// Signed in with no gamertag to be found (a page without the header, opened in a new tab), it's refused: the page may
// show it where nothing would replace it
export const readGamer = (page: Document): Gamer => {
  const id = /(?:^|;\s*)GamerID=(\d+)/.exec(page.cookie)?.[1];
  const raw = rawGamertag(page, id);
  if (!raw) {
    if (id) {
      throw new Error(
        'signed in, but the gamertag is nowhere to be read (no header here): open this page from one with the header, ' +
          'with capture mode on, so it can be taken out'
      );
    }
    return { id, tags: [] };
  }
  const spaced = decodeURIComponent(raw.replaceAll('+', ' '));
  const forms = [raw, spaced, spaced.replaceAll(' ', ''), spaced.replaceAll(' ', '+'), encodeURIComponent(spaced)];
  const tags = [...new Set(forms)].sort((a, b) => b.length - a.length);
  return { id, tags };
};

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// One pattern for every form, longest first so a form with spaces is replaced whole; the tag only as a whole word (not
// in "Awesome Gamer" or another gamer's "SomeGamers"), and the id only as a whole number. A JSON escape before either
// (\n, \t, \u0027) ends a word, as JSON text holds them as letters and digits
const afterEscape = '(?<=\\\\[bfnrt])|(?<=\\\\u[0-9a-fA-F]{4})';
const patterns = ({ id, tags }: Gamer): [RegExp, string][] => [
  ...(tags.length
    ? [
        [
          new RegExp(
            `(?:${afterEscape}|(?<![\\p{L}\\p{N}]))(?:${tags.map(escaped).join('|')})(?![\\p{L}\\p{N}])`,
            'giu'
          ),
          placeholderTag
        ] as [RegExp, string]
      ]
    : []),
  ...(id ? [[new RegExp(`(?:${afterEscape}|(?<!\\d))${id}(?!\\d)`, 'g'), placeholderId] as [RegExp, string]] : [])
];

const replaceWith = (text: string, replacing: [RegExp, string][], onReplace = (): void => {}): string =>
  replacing.reduce(
    (out, [pattern, placeholder]) =>
      out.replace(pattern, () => {
        onReplace();
        return placeholder;
      }),
    text
  );

// Replaces the gamer in one piece of text, such as the page's address for the capture's header
export const replaceGamer = (text: string, gamer: Gamer): string => replaceWith(text, patterns(gamer));

// Replaces the gamer in every attribute and text of `document`, a parsed copy of the page; how many it replaced
export const removeGamer = (document: Document, gamer: Gamer): number => {
  const replacing = patterns(gamer);
  let count = 0;
  const replaced = (text: string): string =>
    replaceWith(text, replacing, () => {
      count++;
    });

  for (const element of document.querySelectorAll('*')) {
    for (const { name, value } of element.attributes) {
      const next = replaced(value);
      if (next !== value) {
        element.setAttribute(name, next);
      }
    }
  }
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? '';
    const next = replaced(text);
    if (next !== text) {
      node.nodeValue = next;
    }
  }
  return count;
};

// The signed-in reader's own parts of the header, blanked in `document`, a parsed copy of the page: the gamer panel the
// site's script fills (its feeds, messages and stats), the score beside the gamertag and their picture. Whether any
// were there
export const blankGamer = (document: ParentNode): boolean => {
  let blanked = false;
  for (const panel of document.querySelectorAll('.nav-gamer')) {
    blanked ||= panel.childNodes.length > 0;
    panel.replaceChildren();
  }
  for (const score of document.querySelectorAll('nav.nav-primary .gamer .info small')) {
    score.textContent = '0';
    blanked = true;
  }
  for (const picture of document.querySelectorAll('nav.nav-primary .gamer img[src]')) {
    picture.removeAttribute('src');
    blanked = true;
  }
  return blanked;
};

// The site's own placeholder pictures, small (32 px and under) and full size
export const placeholderPicture = {
  small: '/images/placeholder/thumb-ta-sm.png',
  large: '/images/placeholder/thumb-ta.png'
};

// Where the site shows gamers' pictures: in a link to their page, a solution's author, a friends stack (not the game's
// header panel, whose classes include `gamer` on a gamer's game page)
const pictureHolders = 'a[href^="/gamer/"], li.solution > .gamer, .img-stack';

// Where staff pages write gamertags as plain values: a walkthrough's or page's Created by and Locked by fields, and the
// manage page's gamers list
const nameFields = 'input[id$="ByGamerTag"][value]';
const plainNames = `${nameFields}, #scrolllstWalkthroughGamers td.c1`;

const plainNameOf = (element: Element): string | undefined =>
  (element instanceof HTMLInputElement ? element.getAttribute('value') : element.textContent)?.trim() || undefined;

const gamertagOf = (href: string): string | undefined => {
  const raw = /^\/gamer\/([^/?#]+)/.exec(href)?.[1];
  return raw && decodeURIComponent(raw.replaceAll('+', ' '));
};

// Every gamer in `document`, a parsed copy of the page, given a stand-in (Gamer 1, Gamer 2, … in the order they first
// appear; the signed-in gamer, already replaced, stays Gamertag): their links, names (as a whole text, alt/title, or a
// staff page's plain value) and pictures, which become the site's placeholder, so a fixture holds no one's name or
// picture and fetches fewer images.
// Names in what gamers wrote (a comment's "@name") stay. How many other gamers and pictures it replaced
export const standInGamers = (document: Document): { gamers: number; pictures: number } => {
  const names = new Map<string, string>([[placeholderTag, placeholderTag]]);
  const standIn = (name: string): string => {
    if (!names.has(name)) {
      names.set(name, `Gamer ${names.size}`);
    }
    return names.get(name) ?? name;
  };
  for (const element of document.querySelectorAll('a[href^="/gamer/"], .img-stack img[alt]')) {
    const name =
      element instanceof HTMLAnchorElement
        ? gamertagOf(element.getAttribute('href') ?? '')
        : element.getAttribute('alt');
    if (name) {
      standIn(name);
    }
  }
  for (const element of document.querySelectorAll(plainNames)) {
    const name = plainNameOf(element);
    if (name) {
      standIn(name);
    }
  }

  for (const link of document.querySelectorAll('a[href^="/gamer/"]')) {
    const href = link.getAttribute('href') ?? '';
    const name = gamertagOf(href);
    if (name) {
      link.setAttribute('href', href.replace(/^\/gamer\/[^/?#]+/, `/gamer/${standIn(name).replaceAll(' ', '+')}`));
    }
  }
  for (const element of document.querySelectorAll('[alt], [title]')) {
    for (const attribute of ['alt', 'title']) {
      const value = element.getAttribute(attribute);
      if (value !== null && names.has(value)) {
        element.setAttribute(attribute, standIn(value));
      }
    }
  }
  for (const input of document.querySelectorAll(nameFields)) {
    const name = plainNameOf(input);
    if (name) {
      input.setAttribute('value', standIn(name));
    }
  }
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? '';
    const name = text.trim();
    if (names.has(name) && name !== standIn(name)) {
      node.nodeValue = text.replace(name, standIn(name));
    }
  }
  let pictures = 0;
  for (const picture of document.querySelectorAll('img')) {
    const alt = picture.getAttribute('alt');
    if (!picture.closest(pictureHolders) && !(alt !== null && [...names.values()].includes(alt))) {
      continue;
    }
    const size = Number(picture.getAttribute('width') ?? 0);
    const small = picture.classList.contains('smallicon') || (size > 0 && size <= 32) || /\/thumbs\//.test(picture.src);
    picture.setAttribute('src', small ? placeholderPicture.small : placeholderPicture.large);
    picture.removeAttribute('srcset');
    picture.removeAttribute('sizes');
    pictures++;
  }
  return { gamers: names.size - 1, pictures };
};

// Refuses a capture that still holds the gamer
export const checkNoGamer = (html: string, gamer: Gamer): void => {
  if (patterns(gamer).some(([pattern]) => new RegExp(pattern.source, pattern.flags.replace('g', '')).test(html))) {
    throw new Error("the capture still holds the signed-in gamer's id or gamertag: nothing was saved");
  }
};
