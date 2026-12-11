import { clickOnEnterOrSpace, linkAction } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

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
}

// Steps through a site's copied reviews or guides when it has several, one at a time (PlaystationTrophies can link a
// game per part of a collection, PSNProfiles a guide per author): the site's own pagination markup (as on its forums),
// styled by _site-pagination.scss
export const SitePagination = ({ page, pages, onPage, noun }: SitePaginationProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  // The page last pressed for, here
  const pressedForRef = useRef<number | null>(null);

  // An arrow with none on the page it goes to (< to the first, > to the last) goes from under the focus, which drops to
  // the page: the focus moves to the page it went to. Only while it's dropped, so an arrow or number still there keeps
  // it, as does anywhere the user has put it since
  useLayoutEffect(() => {
    const { activeElement } = document;
    if (pressedForRef.current === page && (activeElement === null || activeElement === document.body)) {
      listRef.current?.querySelector<HTMLElement>('li.current > a')?.focus();
    }
    pressedForRef.current = null;
  }, [page]);

  const go = (to: number) => ({
    href: '#',
    role: 'button' as const,
    onClick: ((event) => {
      const bar = event.currentTarget.closest('.info');
      pressedForRef.current = to;
      linkAction(() => onPage(to, bar))(event);
    }) satisfies MouseEventHandler<HTMLElement>,
    onKeyDown: clickOnEnterOrSpace
  });

  return (
    <ul class="pagination" ref={listRef}>
      {page > 0 && (
        <li class="prevnext">
          <a {...go(page - 1)} aria-label={`Previous ${noun}`}>
            &lt;
          </a>
        </li>
      )}
      {Array.from({ length: pages }, (_, index) => (
        <li key={index} class={index === page ? 'current' : undefined}>
          <a
            {...go(index)}
            aria-label={`${noun === 'review' ? 'Review' : 'Guide'} ${index + 1} of ${pages}`}
            aria-current={index === page ? 'true' : undefined}
          >
            {index + 1}
          </a>
        </li>
      ))}
      {page < pages - 1 && (
        <li class="prevnext">
          <a {...go(page + 1)} aria-label={`Next ${noun}`}>
            &gt;
          </a>
        </li>
      )}
    </ul>
  );
};
