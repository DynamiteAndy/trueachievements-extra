import { oneLine } from '@ta-x-lib';

import type { ReviewScore } from '../imported-review';

// The site's official review where it shows it in full in the main column (article.newsitem in the reviews' holder),
// as it does for a game with no user reviews; elsewhere it shows only its side column's Official Site Review
export type SiteOfficialReview = {
  article: HTMLElement;
  // The review's summary, as the side column's section shows it
  summary: string;
  score?: ReviewScore;
  // The review's own page
  href?: string;
};

// What ends a review's text without being part of its closing paragraph: its line breaks, the reviewer's note
// (div.quote) and the newer reviews' note under the score (section.review)
const isClosingExtra = (node: Node): boolean =>
  node.nodeType === Node.TEXT_NODE
    ? !node.textContent?.trim()
    : node instanceof Element && (node.matches('br, script, .quote, section') || !node.textContent.trim());

// Text-level tags that run on within a paragraph of an older review's text, which is broken by line breaks only
const inline = new Set(['A', 'B', 'EM', 'I', 'SPAN', 'STRONG', 'U']);

const flatText = (nodes: Node[]): string =>
  oneLine({ textContent: nodes.map((node) => node.textContent ?? '').join('') });

// A newer review's Summary (the text between its h2 and its ring); an older one's closing paragraph, the last before
// its reviewer's note, standing in for it as it has none
const summaryOf = (nodes: Node[]): string => {
  const heading = nodes.findIndex((node) => node.nodeName === 'H2' && node.textContent?.trim() === 'Summary');

  if (heading !== -1) {
    const rest = nodes.slice(heading + 1);
    const end = rest.findIndex((node) => node instanceof Element && node.matches('.review-score, section'));
    return flatText(end === -1 ? rest : rest.slice(0, end));
  }

  const body = [...nodes];
  while (body.length > 0 && isClosingExtra(body.at(-1) as Node)) {
    body.pop();
  }

  const last = body.at(-1);
  if (last instanceof Element && !inline.has(last.nodeName)) {
    return flatText([last]);
  }

  const start = body.findLastIndex((node) => node instanceof Element && !inline.has(node.nodeName));
  return flatText(body.slice(start + 1));
};

// The site's ring (div.review-score): its own number, and the share its second circle's dash fills
const scoreOf = (ring: Element | null): ReviewScore | undefined => {
  const text = ring?.querySelector('text')?.textContent.trim();
  const filled = ring?.querySelectorAll('circle')[1];
  const length = Number(filled?.getAttribute('stroke-dasharray'));
  const gap = Number(filled?.getAttribute('stroke-dashoffset') ?? 0);

  return text && length > 0 ? { text, share: Math.min(1, Math.max(0, 1 - gap / length)) } : undefined;
};

export const readOfficialReview = (holder: HTMLElement): SiteOfficialReview | undefined => {
  const article = holder.querySelector<HTMLElement>(':scope > article.newsitem');
  const text = article?.querySelector(':scope > section.game-review');

  if (!article || !text) {
    return undefined;
  }

  const summary = summaryOf([...text.childNodes]);
  if (!summary) {
    return undefined;
  }

  return {
    article,
    summary,
    score: scoreOf(text.querySelector(':scope > .review-score')),
    href: article.querySelector(':scope > .share > a.vc')?.getAttribute('href')?.split('#')[0] || undefined
  };
};
