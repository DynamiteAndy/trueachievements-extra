import { useState } from 'preact/hooks';

import { useKeptInPlace } from './keep-in-place';

export interface ShownPosts {
  // The post on show among a site's `count`: the one paged to (the first until then), clamped to those it has. Its
  // page number stays as the site's posts change (one linked, removed or imported)
  pageOf: (site: string, count: number) => number;
  // Pages a site to `page`, keeping the pagination's bar where it was clicked as the post below changes height
  turn: (site: string, page: number, bar: Element | null) => void;
}

// Which of each site's copied posts is on show, one at a time
export const useShownPosts = (): ShownPosts => {
  const [pages, setPages] = useState<Partial<Record<string, number>>>({});
  const keep = useKeptInPlace();

  return {
    pageOf: (site, count) => Math.max(0, Math.min(pages[site] ?? 0, count - 1)),
    turn: (site, page, bar) => {
      keep(bar);
      setPages((before) => ({ ...before, [site]: page }));
    }
  };
};
