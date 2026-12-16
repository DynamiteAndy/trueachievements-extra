import sheet from '@ta-x-scss/index.scss';
import { elementOf, find, mountForTest, pressKey } from '@ta-x-test';
import { useState } from 'preact/hooks';

import { SitePagination } from './SitePagination';

describe('game/shared/guide-sites/SitePagination', () => {
  // As lightningcss writes it, compared without spaces
  const css = sheet.replace(/\s+/g, '');

  // The site's a { outline: 0 !important } takes the browser's ring off the page links: from the keyboard ours show the
  // hover look (white text on the fill) and a white ring inside, in a copied review's and an imported guide's top bar
  test.each(['.ta-x-copied-review>article', '.ta-x-achievement-guide+article'])(
    "shows the hover look and a ring on a page link focused from the keyboard, in %s's top bar",
    (post) => {
      const items = `body.trueachievement-extras${post}>.info>ul.pagination>li`;

      expect(css).toContain(`${items}:has(>a:focus-visible){background:#0e5814;border-color:#0e5814}`);
      expect(css).toContain(`${items}:has(>a:focus-visible)>a{color:#fff}`);
      expect(css).toContain(`${items}>a:focus-visible{outline-offset:-2px;outline:2pxsolid#fff!important}`);
      expect(css).toContain(
        `body.trueachievement-extras[data-theme=dark]${post}>.info>ul.pagination>li:has(>a:focus-visible){background:#444}`
      );
    }
  );
  // Paged as a feature does: the page it's told to go to is shown
  const Paged = ({ from, pages, onPage }: { from: number; pages: number; onPage?: (page: number) => void }) => {
    const [page, setPage] = useState(from);

    return (
      <SitePagination
        page={page}
        pages={pages}
        noun="guide"
        site="PSNProfiles"
        onPage={(to) => {
          setPage(to);
          onPage?.(to);
        }}
      />
    );
  };

  const link = (list: Element, label: string) => find<HTMLElement>(`a[aria-label="${label}"]`, list);

  // Several sites' paginations can be on the page at once, so each link's label names its site
  test("names the site and what's paged in each link's label", () => {
    const list = elementOf(
      mountForTest(
        <SitePagination page={1} pages={3} noun="review" site="Gamertag Nation" onPage={() => {}} />,
        document.body
      )
    );

    expect([...list.querySelectorAll('a')].map((anchor) => anchor.getAttribute('aria-label'))).toEqual([
      'Previous Gamertag Nation review',
      'Gamertag Nation review 1 of 3',
      'Gamertag Nation review 2 of 3',
      'Gamertag Nation review 3 of 3',
      'Next Gamertag Nation review'
    ]);
  });

  // As the forums pick them: the first, the last and the one shown with its neighbours, a bar where pages are skipped
  test.each([
    [0, '< [1] 2 | 9 >'],
    [2, '< 1 2 [3] 4 | 9 >'],
    [3, '< 1 | 3 [4] 5 | 9 >'],
    [6, '< 1 | 6 [7] 8 9 >'],
    [8, '< 1 | 8 [9] >']
  ])('shows page %i of nine as %s', (page, shown) => {
    const list = elementOf(
      mountForTest(
        <SitePagination page={page} pages={9} noun="guide" site="PSNProfiles" onPage={() => {}} />,
        document.body
      )
    );

    expect(
      [...list.children]
        .map((item) =>
          item.matches('.ellip') ? '|' : item.matches('.current') ? `[${item.textContent}]` : item.textContent
        )
        .join(' ')
    ).toBe(shown);
  });

  // The arrows stay at the ends, as the forums' do, but go nowhere there
  test.each([
    [0, 'Previous PSNProfiles guide'],
    [2, 'Next PSNProfiles guide']
  ])('keeps the arrow on page %i, where it goes nowhere', (from, arrow) => {
    const onPage = vi.fn();
    const list = elementOf(mountForTest(<Paged from={from} pages={3} onPage={onPage} />, document.body));

    pressKey(link(list, arrow), 'Enter');

    expect(link(list, arrow).getAttribute('aria-disabled')).toBe('true');
    expect(onPage).not.toHaveBeenCalled();
  });

  // Every arrow and the number pressed stay on the page it went to, so the focus stays on what was pressed
  test.each(['Next PSNProfiles guide', 'PSNProfiles guide 9 of 9'])('leaves the focus on %s once pressed', (label) => {
    const onPage = vi.fn();
    const list = elementOf(mountForTest(<Paged from={0} pages={9} onPage={onPage} />, document.body));
    link(list, label).focus();

    pressKey(link(list, label), 'Enter');

    expect(onPage).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(link(list, label));
  });
});
