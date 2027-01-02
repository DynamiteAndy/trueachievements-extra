import { siteUrl } from '@ta-x-site';

// What to search the sales list for to find an article's row. The search finds a title holding the term exactly as
// written, symbols and all, so each term is one the title is most likely to hold

// A name with only its letters and digits, as the store's addresses reduce it, so a name and an address compare
const reduced = (name: string): string =>
  name
    .normalize('NFD')
    .replaceAll('&', 'and')
    .replace(/[^a-z\d]/gi, '')
    .toLowerCase();

const words = (slug: string): string[] => slug.split('-').filter(Boolean);

// The game's name as the article writes it, when the row's name starts with it, else as its address does
const gameName = (rowName: string, gameSlug: string): string => {
  const rowWords = rowName.split(' ');
  const length = rowWords.findIndex(
    (_, index) => reduced(rowWords.slice(0, index + 1).join(' ')) === reduced(gameSlug)
  );

  return length === -1 ? words(gameSlug).join(' ') : rowWords.slice(0, length + 1).join(' ');
};

const firstTerm = (rowName: string, storeSlug: string, gameSlug: string): string => {
  if (!storeSlug || reduced(rowName) === reduced(storeSlug)) {
    return rowName;
  }

  // The address has "--" for the " - " before an edition's name
  const split = storeSlug.lastIndexOf('--');
  const before = words(storeSlug.slice(0, Math.max(split, 0))).at(-1);
  const after = words(storeSlug.slice(split + 2));

  if (before && after.length > 0) {
    return `${before} - ${after.join(' ')}`;
  }

  return gameSlug && reduced(storeSlug).startsWith(reduced(gameSlug))
    ? gameName(rowName, gameSlug)
    : words(storeSlug).join(' ');
};

// A part of the game's name with nothing in it the two sites may write differently: its longest run without
// punctuation or symbols. A title holding `first` would have been found, so it's shortened until it isn't one of those
const shorterTerm = (name: string, first: string): string | null => {
  const [longest = ''] = name
    .split(/[^\p{L}\p{N}\s]+/u)
    .map((run) => run.trim())
    .toSorted((a, b) => b.length - a.length);
  const kept = longest.split(' ');

  while (kept.length > 1 && kept.join(' ').toLowerCase().includes(first.toLowerCase())) {
    kept.pop();
  }

  const term = kept.join(' ');

  return term.length >= 3 && !term.toLowerCase().includes(first.toLowerCase()) ? term : null;
};

export const searchTerms = ({
  name,
  storeSlug,
  gameUrl
}: {
  name: string;
  storeSlug: string;
  gameUrl: string;
}): [string] | [string, string] => {
  const gameSlug = /^\/game\/([^/]+)/i.exec(new URL(gameUrl, siteUrl).pathname)?.[1] ?? '';
  const first = firstTerm(name, storeSlug, gameSlug);
  const second = shorterTerm(gameName(name, gameSlug), first);

  return second === null ? [first] : [first, second];
};
