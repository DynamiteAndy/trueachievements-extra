// Dev builds only. Takes the signed-in gamer out of a capture (capture.ts): their id and gamertag, read from the page,
// are replaced everywhere in the copy (links, the avatar's alt text, the progress image's address, the header's menus),
// and a capture still holding either is refused, so a new place the site shows them can't reach a fixture unnoticed.

export type Gamer = { id?: string; tags: string[] };

// What they become in a fixture
export const placeholderId = '0';
export const placeholderTag = 'Gamertag';

// The signed-in gamer: the id from the site's GamerID cookie, the gamertag from the header's link to their page, in
// each form the site writes it (as in the link, with its spaces, without them, encoded). Signed out, there's neither
export const readGamer = (page: Document): Gamer => {
  const id = /(?:^|;\s*)GamerID=(\d+)/.exec(page.cookie)?.[1];
  const href = page.querySelector('header a[href^="/gamer/"]')?.getAttribute('href');
  const raw = href?.split('/')[2];
  if (!raw) {
    return { id, tags: [] };
  }
  const spaced = decodeURIComponent(raw.replaceAll('+', ' '));
  const forms = [raw, spaced, spaced.replaceAll(' ', ''), spaced.replaceAll(' ', '+'), encodeURIComponent(spaced)];
  const tags = [...new Set(forms)].sort((a, b) => b.length - a.length);
  return { id, tags };
};

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// One pattern for every form, longest first so a form with spaces is replaced whole; the tag only as a whole word (not
// in "Awesome Gamer" or another gamer's "SomeGamers"), and the id only as a whole number
const patterns = ({ id, tags }: Gamer): [RegExp, string][] => [
  ...(tags.length
    ? [
        [
          new RegExp(`(?<![\\p{L}\\p{N}])(?:${tags.map(escaped).join('|')})(?![\\p{L}\\p{N}])`, 'giu'),
          placeholderTag
        ] as [RegExp, string]
      ]
    : []),
  ...(id ? [[new RegExp(`(?<!\\d)${id}(?!\\d)`, 'g'), placeholderId] as [RegExp, string]] : [])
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

// Refuses a capture that still holds the gamer
export const checkNoGamer = (html: string, gamer: Gamer): void => {
  if (patterns(gamer).some(([pattern]) => new RegExp(pattern.source, pattern.flags.replace('g', '')).test(html))) {
    throw new Error("the capture still holds the signed-in gamer's id or gamertag: nothing was saved");
  }
};
