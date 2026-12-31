import { callAll } from '@ta-x-lib';
import { type PlacedPart, sharedRootOf } from '@ta-x-page';

import { hideRow, type HideRowOptions, type RowRoot } from './hide-row';

// A list's hidden rows, shown together from its one root
interface HiddenRows {
  parts: Map<HTMLElement, PlacedPart>;
  show: () => void;
}

const hiddenRows = new WeakMap<Element, HiddenRows>();
// The lists changed since the last show, so hiding many rows shows each list's once
const changed = new Set<HiddenRows>();
let lastKey = 0;

const hiddenRowsOf = (list: Element): HiddenRows => {
  const existing = hiddenRows.get(list);
  if (existing) {
    return existing;
  }

  const root = sharedRootOf(list).partsOf('hidden-rows');
  const parts: HiddenRows['parts'] = new Map();
  const rows = { parts, show: () => root.show([...parts.values()]) };
  hiddenRows.set(list, rows);

  return rows;
};

const rootIn = (list: Element, row: HTMLElement): RowRoot => {
  const rows = hiddenRowsOf(list);
  const key = ++lastKey;

  return {
    render: (part) => {
      rows.parts.set(row, { key, part, place: row });
      changed.add(rows);
    },
    unmount: () => {
      rows.parts.delete(row);
      changed.add(rows);
    }
  };
};

const showChanged = (): void => {
  const lists = [...changed];
  changed.clear();
  lists.forEach(({ show }) => show());
};

// hideRow for many rows, those of a list (`lists`, its selector) from the root its features share. Returns what gives
// them back
export const hideRows = (rows: Omit<HideRowOptions, 'rootFor'>[], lists: string): (() => void) => {
  const rootFor = (row: HTMLElement): RowRoot | null => {
    const list = row.closest(lists);

    return list && rootIn(list, row);
  };
  const giveBacks = rows.map((row) => hideRow({ ...row, rootFor }));
  showChanged();

  return () => {
    callAll(giveBacks);
    showChanged();
  };
};
