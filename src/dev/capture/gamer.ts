// Dev builds only. Takes the signed-in gamer out of a capture (capture.ts): their id and gamertag, read from the page,
// are replaced everywhere in the copy (links, the avatar's alt text, the progress image's address, the header's menus),
// and a capture still holding either is refused, so a new place the site shows them can't reach a fixture unnoticed.

export type Gamer = { id?: string; tags: string[] };

// What they become in a fixture
const placeholderId = '0';
const placeholderTag = 'Gamertag';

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

// The signed-in gamer's TrueAchievement score as the header shows it, digits only, or undefined signed out. The site
// sends it in some request keys (the gamer header's), where it would tell who recorded them
export const readScore = (page: ParentNode): string | undefined =>
  page.querySelector('nav.nav-primary .gamer .info small')?.textContent.replace(/\D/g, '') || undefined;

// The signed-in reader's own parts of the page, blanked in `document`, a parsed copy of it: the gamer panel the site's
// script fills (its feeds, messages and stats), the score beside the gamertag and their picture, and the forum's
// quick-reply row's score and badges (their completion, games and posts, which together say who they are). Whether
// any were there
export const blankGamer = (document: ParentNode): boolean => {
  let blanked = false;
  for (const panel of document.querySelectorAll('.nav-gamer')) {
    blanked ||= panel.childNodes.length > 0;
    panel.replaceChildren();
  }
  for (const score of document.querySelectorAll('nav.nav-primary .gamer .info small, #divQuickReply > div > b')) {
    score.textContent = '0';
    blanked = true;
  }
  for (const badges of document.querySelectorAll('#divQuickReply > div > .badges')) {
    badges.remove();
    blanked = true;
  }
  for (const picture of document.querySelectorAll('nav.nav-primary .gamer img[src]')) {
    picture.removeAttribute('src');
    blanked = true;
  }
  return blanked;
};

// Our redraw of the site's placeholder picture (Storybook serves it from src/resources/placeholder); an SVG, so one copy
// stays sharp at every size
export const placeholderPicture = '/images/placeholder/thumb-ta.svg';

// Where the site shows gamers' pictures: in a link to their page, a solution's author, a friends stack (not the game's
// header panel, whose classes include `gamer` on a gamer's game page)
const pictureHolders = 'a[href^="/gamer/"], li.solution > .gamer, .img-stack';

// Where staff pages write gamertags as plain values: a walkthrough's or page's Created by and Locked by fields, the
// manage page's gamers list and the walkthrough page's version list (each version's author). The side column's
// friends' scores list names each friend on a link to the game, not to the gamer
const nameFields = 'input[id$="ByGamerTag"][value]';
const plainNames =
  `${nameFields}, #scrolllstWalkthroughGamers td.c1, #scrolllstWalkthroughPageVersion td.c2, ` +
  'ol.gamers > li > a:not([href^="/gamer/"])';

const plainNameOf = (element: Element): string | undefined =>
  (element instanceof HTMLInputElement ? element.getAttribute('value') : element.textContent)?.trim() || undefined;

const isStandIn = (name: string): boolean => name === placeholderTag || /^Gamer \d+$/.test(name);

// A gamer's own page, not one of its sub-pages (their achievements, their game collection)
const ownPage = /^\/gamer\/[^/?#]+\/?$/;

const gamertagOf = (href: string): string | undefined => {
  const raw = /^\/gamer\/([^/?#]+)/.exec(href)?.[1];
  return raw && decodeURIComponent(raw.replaceAll('+', ' '));
};

// Every gamer in `document`, a parsed copy of the page, given a stand-in (Gamer 1, Gamer 2, … in the order they first
// appear; the signed-in gamer, already replaced, stays Gamertag): their links, names (as a whole text, alt/title, or a
// staff page's plain value) and pictures, which become the placeholder, so a fixture holds no one's name or
// picture and fetches fewer images.
// Names in what gamers wrote (a comment's "@name") stay, bar forum signatures, which often hold the gamer's own name
// in some form: each becomes "Signature". How many other gamers, pictures and signatures it replaced
export const standInGamers = (document: Document): { gamers: number; pictures: number; signatures: number } => {
  const names = new Map<string, string>([[placeholderTag, placeholderTag]]);
  // New stand-ins follow the highest one a partly scrubbed fixture already holds, so no two people share a number
  let last = Math.max(
    0,
    ...[...document.documentElement.outerHTML.matchAll(/Gamer(?: |\+|%20)(\d+)/g)].map((match) => Number(match[1]))
  );
  // A name a fixture already stands in for (Gamer 3) stays, so scrubbing a fixture again changes nothing
  const standIn = (name: string): string => {
    if (isStandIn(name)) {
      return name;
    }
    if (!names.has(name)) {
      last++;
      names.set(name, `Gamer ${last}`);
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

  // A link to a gamer's own page shows their name, which can differ from its address (in case, or with an Xbox #1234
  // suffix): it's known as their name from then on, so it and their picture's text get the address's stand-in
  const aliases = new Map<string, string>();
  for (const link of document.querySelectorAll('a[href^="/gamer/"]')) {
    const href = link.getAttribute('href') ?? '';
    const name = gamertagOf(href);
    if (!name) {
      continue;
    }
    const stand = standIn(name);
    link.setAttribute('href', href.replace(/^\/gamer\/[^/?#]+/, `/gamer/${stand.replaceAll(' ', '+')}`));
    const shown = link.textContent.trim();
    if (ownPage.test(href) && link.children.length === 0 && shown) {
      aliases.set(shown.toLowerCase(), stand);
    }
  }
  const standInFor = (value: string): string | undefined =>
    names.has(value) ? standIn(value) : aliases.get(value.toLowerCase());
  for (const element of document.querySelectorAll('[alt], [title]')) {
    for (const attribute of ['alt', 'title']) {
      const value = element.getAttribute(attribute);
      if (value === null) {
        continue;
      }
      // ...whole, or in a news comment's picture ("Posted by <name> on 16 Dec 2026")
      const posted = /^(Posted by )(.+?)( on .*)$/.exec(value);
      const whole = standInFor(value);
      const inPosted = posted && standInFor(posted[2] ?? '');
      if (whole) {
        element.setAttribute(attribute, whole);
      } else if (posted && inPosted) {
        element.setAttribute(attribute, `${posted[1]}${inPosted}${posted[3]}`);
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
    const stand = name && standInFor(name);
    if (stand && name !== stand) {
      node.nodeValue = text.replace(name, stand);
    }
  }
  let pictures = 0;
  for (const picture of document.querySelectorAll('img')) {
    const alt = picture.getAttribute('alt');
    // ...or named for a gamer, a stand-in from an earlier scrub included. A gamer's game page names the game's header
    // art (div.bg) for the gamer, but it's the game's picture
    const namedForGamer =
      alt !== null && !picture.matches('div.bg > img') && (isStandIn(alt) || [...names.values()].includes(alt));
    if (!picture.closest(pictureHolders) && !namedForGamer) {
      continue;
    }
    picture.setAttribute('src', placeholderPicture);
    picture.removeAttribute('srcset');
    picture.removeAttribute('sizes');
    pictures++;
  }
  // Under a post (not the line under a review or solution counting its comments, which shares the class), and the
  // gamer's own, in the forum's post form
  const signatures = document.querySelectorAll('.sig:not(.sub-comments-info), #txtSignature');
  for (const signature of signatures) {
    signature.replaceChildren('Signature');
  }
  return { gamers: names.size - 1, pictures, signatures: signatures.length };
};

// Refuses a capture that still holds the gamer
export const checkNoGamer = (html: string, gamer: Gamer): void => {
  if (patterns(gamer).some(([pattern]) => new RegExp(pattern.source, pattern.flags.replace('g', '')).test(html))) {
    throw new Error("the capture still holds the signed-in gamer's id or gamertag: nothing was saved");
  }
};
