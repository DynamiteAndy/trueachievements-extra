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
        onPage={(to) => {
          setPage(to);
          onPage?.(to);
        }}
      />
    );
  };

  const link = (list: Element, label: string) => find<HTMLElement>(`a[aria-label="${label}"]`, list);

  // The arrow goes from under the focus as it's pressed, which would drop it to the page
  test.each([
    ['>', 'the last', 1, 'Next guide', 'Guide 3 of 3'],
    ['<', 'the first', 1, 'Previous guide', 'Guide 1 of 3']
  ])('moves the focus to the page %s goes to when that is %s, where %s is gone', (_, __, from, arrow, to) => {
    const list = elementOf(mountForTest(<Paged from={from} pages={3} />, document.body));
    link(list, arrow).focus();

    pressKey(link(list, arrow), 'Enter');

    expect(list.querySelector(`a[aria-label="${arrow}"]`)).toBeNull();
    expect(document.activeElement).toBe(link(list, to));
  });

  // Still there on the page it went to, the arrow keeps the focus
  test('leaves the focus on an arrow that stays', () => {
    const list = elementOf(mountForTest(<Paged from={0} pages={3} />, document.body));
    link(list, 'Next guide').focus();

    pressKey(link(list, 'Next guide'), 'Enter');

    expect(document.activeElement).toBe(link(list, 'Next guide'));
  });

  // Only while the focus is dropped: once the user has put it elsewhere, the arrow's page arriving later leaves it there
  test("doesn't take the focus back once it's been put elsewhere", () => {
    const root = mountForTest(<SitePagination page={1} pages={3} noun="guide" onPage={() => {}} />, document.body);
    pressKey(link(elementOf(root), 'Next guide'), 'Enter');
    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();

    root.render(<SitePagination page={2} pages={3} noun="guide" onPage={() => {}} />);

    expect(document.activeElement).toBe(outside);
    outside.remove();
  });
  // Pressed for a page the owner didn't show, a change to another page later isn't the press's
  test("doesn't move the focus to a page it wasn't pressed for", () => {
    const root = mountForTest(<SitePagination page={1} pages={3} noun="guide" onPage={() => {}} />, document.body);
    pressKey(link(elementOf(root), 'Next guide'), 'Enter');
    (document.activeElement as HTMLElement | null)?.blur();

    root.render(<SitePagination page={0} pages={3} noun="guide" onPage={() => {}} />);

    expect(document.activeElement).toBe(document.body);
  });
});
