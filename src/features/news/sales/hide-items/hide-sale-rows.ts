import { callAll } from '@ta-x-lib';
import { type PlacedPart } from '@ta-x-page';
import { hideRow, type RowRoot } from '@ta-x-ui';

import { saleTableOf } from '../sale-table';

// A table's hidden rows, shown together from its one root
interface HiddenRows {
  parts: Map<HTMLElement, PlacedPart>;
  show: () => void;
}

const hiddenRows = new WeakMap<Element, HiddenRows>();
// The tables changed since the last show, so hiding many rows shows each table's once
const changed = new Set<HiddenRows>();
let lastKey = 0;

const hiddenRowsOf = (row: HTMLElement): HiddenRows | null => {
  const table = row.closest('table');
  const tableParts = saleTableOf(row)?.partsOf('hide-items');
  if (!table || !tableParts) {
    return null;
  }

  const parts: HiddenRows['parts'] = new Map();
  const rows = hiddenRows.get(table) ?? { parts, show: () => tableParts.show([...parts.values()]) };
  hiddenRows.set(table, rows);

  return rows;
};

const rootFor = (row: HTMLElement): RowRoot => {
  const rows = hiddenRowsOf(row);
  const key = ++lastKey;

  return {
    render: (part) => {
      rows?.parts.set(row, { key, part, place: row });
      if (rows) {
        changed.add(rows);
      }
    },
    unmount: () => {
      rows?.parts.delete(row);
      if (rows) {
        changed.add(rows);
      }
    }
  };
};

const showChanged = (): void => {
  const tables = [...changed];
  changed.clear();
  tables.forEach(({ show }) => show());
};

// Hides sale rows (given each row or a cell in it) for one of the hide features. They share the prefix, so hideRow
// merges their reasons on a row both hide ("Hide Owned Items and Unobtainable Items"). Returns what gives them back
export const hideSaleRows = (elements: HTMLElement[], hiddenBy: string): (() => void) => {
  const giveBacks = elements.map((element) => hideRow({ element, method: 'table', prefix: 'Hide', hiddenBy, rootFor }));
  showChanged();

  return () => {
    callAll(giveBacks);
    showChanged();
  };
};
