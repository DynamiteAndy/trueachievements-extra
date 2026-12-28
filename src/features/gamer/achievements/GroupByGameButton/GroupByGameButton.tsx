import { SearchAndFilterButton } from '@ta-x-ui';
import { useLayoutEffect, useState } from 'preact/hooks';

import styles from '../styles';

const gameName = (row: HTMLTableRowElement): string => row.querySelector('.gamethumb img')?.getAttribute('alt') ?? '';

// Sorts the achievement list's rows by game and restripes them. Returns the undo, which puts each row back in its place
// with its own striping
const groupByGame = (): (() => void) | undefined => {
  const tbody = document.querySelector('table#oAchievementList tbody');
  if (!tbody) {
    return undefined;
  }
  const rows = [...tbody.querySelectorAll<HTMLTableRowElement>('tr.even, tr.odd')];
  const places = rows.map((row) => ({ row, next: row.nextSibling, className: row.className }));

  rows
    .sort((a, b) => gameName(a).localeCompare(gameName(b)))
    .forEach((row, index) => {
      row.classList.remove('odd', 'even');
      row.classList.add(index % 2 === 0 ? 'even' : 'odd');

      tbody.appendChild(row);
    });

  // Last first, so each row's old next sibling is already back in place. Rows the site has since taken out (it swaps the
  // list when its page changes) stay out
  return () =>
    places
      .filter(({ row }) => row.parentNode === tbody)
      .toReversed()
      .forEach(({ row, next, className }) => {
        tbody.insertBefore(row, next?.parentNode === tbody ? next : null);
        row.className = className;
      });
};

// The achievement list's button that groups the achievements by game. Each press groups the list as it is then: the
// site swaps in another page of it without loading the page again. The grouping lasts while the button is there: once
// it's gone (the setting turned off), the rows go back to the site's order and striping
export const GroupByGameButton = () => {
  const [presses, setPresses] = useState(0);

  useLayoutEffect(() => (presses > 0 ? groupByGame() : undefined), [presses]);

  return (
    <SearchAndFilterButton class={styles.groupByGameButton} onClick={() => setPresses((count) => count + 1)}>
      Group achievements by game
    </SearchAndFilterButton>
  );
};
