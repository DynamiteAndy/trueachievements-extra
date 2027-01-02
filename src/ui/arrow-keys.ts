import { pressedWithModifier } from './click-on-enter-or-space';

// Where each key moves to from the item at `from` of `count`, round from the last to the first and back
const moves: Record<string, (from: number, count: number) => number> = {
  ArrowRight: (from, count) => (from + 1) % count,
  ArrowLeft: (from, count) => (from - 1 + count) % count,
  Home: () => 0,
  End: (_from, count) => count - 1
};

// For a row of controls that is one Tab stop (a tab bar, the emoji picker's panels): the place among `items` a key
// pressed on one of them moves the focus to, or null for any other key. Only from an item itself, not something in one
export const movedTo = (event: KeyboardEvent, items: Element[]): number | null => {
  const move = moves[event.key];
  const from = items.findIndex((item) => item === event.target);

  return !move || from === -1 || pressedWithModifier(event) ? null : move(from, items.length);
};
