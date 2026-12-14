import { clickOnEnterOrSpace, linkAction } from '@ta-x-ui';

import type { MouseEventHandler } from 'preact';

export interface SitePaginationProps {
  // The one shown (0-based) and how many the site has copied
  page: number;
  pages: number;
  // With the post's top bar the pagination was clicked in, for its owner to keep in place (useKeptInPlace) as the copy
  // below it changes height
  onPage: (page: number, bar: Element | null) => void;
  // What's paged through, for its links' labels: a review, or a guide
  noun: 'review' | 'guide';
  // The site's name, for its links' labels: several sites' paginations can be on the page at once
  site: string;
}

// The pages a pagination shows, as the site's forums pick them: the first, the last, and the one shown with its
// neighbours; a gap between two that aren't next to each other is drawn as a separator
export const shownPages = (page: number, pages: number) =>
  [...new Set([0, page - 1, page, page + 1, pages - 1])]
    .filter((index) => index >= 0 && index < pages)
    .toSorted((a, b) => a - b);

// Steps through a site's copied reviews or guides when it has several, one at a time (PlaystationTrophies can link a
// game per part of a collection, PSNProfiles a guide per author): the site's own pagination markup (as on its forums),
// styled by _site-pagination.scss
export const SitePagination = ({ page, pages, onPage, noun, site }: SitePaginationProps) => {
  // An arrow at its end stays, as the forums' does, but goes nowhere
  const go = (to: number) => {
    const goes = to >= 0 && to < pages;

    return {
      href: '#',
      role: 'button' as const,
      'aria-disabled': goes ? undefined : ('true' as const),
      onClick: ((event) => {
        const bar = event.currentTarget.closest('.info');
        linkAction(() => {
          if (goes) {
            onPage(to, bar);
          }
        })(event);
      }) satisfies MouseEventHandler<HTMLElement>,
      onKeyDown: clickOnEnterOrSpace
    };
  };

  const arrow = (to: number, label: string, text: string) => (
    <li key={label} class="prevnext">
      <a {...go(to)} aria-label={label}>
        {text}
      </a>
    </li>
  );

  return (
    <ul class="pagination">
      {arrow(page - 1, `Previous ${site} ${noun}`, '<')}
      {shownPages(page, pages).flatMap((index, at, shown) => [
        at > 0 && index - shown[at - 1] > 1 && <li key={`gap-${index}`} class="ellip" aria-hidden="true" />,
        <li key={index} class={index === page ? 'current' : undefined}>
          <a
            {...go(index)}
            aria-label={`${site} ${noun} ${index + 1} of ${pages}`}
            aria-current={index === page ? 'true' : undefined}
          >
            {index + 1}
          </a>
        </li>
      ])}
      {arrow(page + 1, `Next ${site} ${noun}`, '>')}
    </ul>
  );
};
