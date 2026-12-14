import { counted } from '@ta-x-lib';
import { SentencesRegex } from '@ta-x-site';

// What people wrote on the pages we capture (forum posts, solutions, comments, walkthroughs, reviews, guides) belongs
// to them, so a fixture holds lorem ipsum in its place: the same markup, and each word the same length, so the text
// wraps and cuts as it does live. Numbers stay (scores, counts, dates), as do links, which hold the achievement, game
// and gamer names features read

// Where people's writing sits
const holders = [
  // TrueAchievements: forum posts and solutions, the comments under them, a walkthrough's pages, news and reviews
  'ul.posts article > .body',
  '.sub-comments > div',
  '.walkthroughpage',
  'article.newsitem > header > p',
  'article.newsitem > section.game-review',
  // ...and the side column's Official Site Review (its summary, under a ring and a link, which stay)
  'aside > section.news > article',
  // News article comment threads
  '.thread-simple .messages .con',
  // News article sale intro text (see saleIntro)
  'article.newsitem > section.sale',
  // XboxAchievements and PlaystationTrophies: guides and reviews
  '.text_res',
  '.list__descr',
  '.progress-listing__descr',
  '.widget__descr',
  // PSNProfiles guides
  '.fr-view',
  // Gamertag Nation guides and reviews
  '.user-feed-addon',
  '.review-body'
].join(', ');

// Inside them, what stays as written: links and buttons, a comment's author line, a rating, the site's own parts of a
// walkthrough page (an achievement's panel too, its description and "Locked") and of a Gamertag Nation guide (its
// "Updated" line). Headings are people's writing too, bar a review's "Summary", which features find it by
const kept =
  'a, button, .subcommentinfo, .icon-rating, .walkthroughpagelinks, .disclaimer, .walkthroughlocked, .ach-panel, ' +
  '.user-feed-addon > em.text-muted';
const isSummary = (heading: Element | null | undefined): boolean => heading?.textContent.trim() === 'Summary';

// A sale article's intro is the section's own text, around its tables: only that, not what's in the region selector,
// headings or tables (features read the headings, and name the sale's groups by them)
const saleIntro = 'article.newsitem > section.sale';
const saleBlocks = 'div, table, ul, ol, form, select, h1, h2, h3, h4, h5, h6';
const outsideIntro = (passage: Element, node: Node): boolean => {
  const block = node.parentElement?.closest(saleBlocks);
  return passage.matches(saleIntro) && !!block && passage.contains(block);
};

// The site's own words in a walkthrough page nobody has edited yet
const sitePlaceholders = new Set(['This page is awaiting editing']);

const lorem = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore ' +
  'magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat ' +
  'duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat ' +
  'cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'
).split(' ');

const byLength = new Map<number, string[]>();
for (const word of new Set(lorem)) {
  byLength.set(word.length, [...(byLength.get(word.length) ?? []), word]);
}
const run = lorem.join('');

// The same word always gets the same stand-in, so repeats still read as repeats
const hash = (text: string): number =>
  Array.from(text).reduce((total, char) => (total * 31 + (char.codePointAt(0) ?? 0)) | 0, 7);

// A lorem word stays (a real "in" or "do" too), as does a single letter, and a stretch of the run, so a second run
// changes nothing
const standInWord = (word: string): string => {
  const { length } = Array.from(word);
  const lower = word.toLowerCase();
  // A length no lorem word has (over 13) gets a stretch of the run of them, the run repeated for one longer than it
  const source = run.repeat(Math.ceil(length / run.length));
  if (length === 1 || byLength.get(length)?.includes(lower) || (length > 13 && source.includes(lower))) {
    return word;
  }
  const pick = hash(lower);
  const choices = byLength.get(length);
  // ...from somewhere in it, ending before it does, so a second run finds it there
  const plain = choices
    ? (choices[Math.abs(pick) % choices.length] ?? '')
    : source.slice(Math.abs(pick) % (source.length - length + 1)).slice(0, length);
  if (length > 1 && word === word.toUpperCase() && word !== word.toLowerCase()) {
    return plain.toUpperCase();
  }
  return word[0] !== word[0]?.toLowerCase() ? plain.charAt(0).toUpperCase() + plain.slice(1) : plain;
};

// A word: letters, with an apostrophe inside (don't, a whole word of its length), kept when it holds a digit (8/10's 8,
// GTA6, 2nd)
const words = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

// A curly quote or dash an older Gamertag Nation review serves mis-encoded (itâ€™s for it’s): kept as it is, as the
// review reader puts it back
const misEncoded = /(â€.?)/u;

export const loremText = (text: string): string =>
  text
    .split(misEncoded)
    .map((part) =>
      misEncoded.test(part) ? part : part.replace(words, (word) => (/\p{N}/u.test(word) ? word : standInWord(word)))
    )
    .join('');

// People's writing sent as markup (a walkthrough editor's AutoSave content) given lorem ipsum, its links' and buttons'
// text kept as in a page
export const loremMarkup = (markup: string): string => {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement?.closest('a, button')) {
      node.nodeValue = loremText(node.nodeValue ?? '');
    }
  }
  return template.innerHTML;
};

// The fixture header's line for it
export const proseLine = (passages: number): string =>
  `People's writing replaced with lorem ipsum, each word the same length (${counted(passages, 'passage')}).`;

// Every passage of people's writing in `document`, a parsed copy of the page, given lorem ipsum. The passages, so the
// header counts only those the condensed fixture keeps
// Bar the posts the site writes itself (the walkthrough team's, which features read)
export const loremProse = (document: Document): Element[] => {
  const sentences = Object.values(SentencesRegex);
  const passages = [...document.querySelectorAll(holders)].filter(
    (passage) =>
      !passage.parentElement?.closest(holders) &&
      !sentences.some((sentence) => sentence.test(passage.textContent.trim()))
  );
  for (const passage of passages) {
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (
        !node.parentElement?.closest(kept) &&
        !outsideIntro(passage, node) &&
        !sitePlaceholders.has(node.nodeValue?.trim() ?? '') &&
        !isSummary(node.parentElement?.closest('h1, h2, h3, h4, h5, h6'))
      ) {
        node.nodeValue = loremText(node.nodeValue ?? '');
      }
    }
  }
  return passages;
};
