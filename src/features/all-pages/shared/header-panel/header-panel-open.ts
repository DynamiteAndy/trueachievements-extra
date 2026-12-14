import { batch, signal, type Signal } from '@preact/signals';

const panels: Signal<boolean>[] = [];

// Whether a panel is open, starting shut. The panel's icon (in the site's header) and the panel (at the end of the page)
// are mounted in different places, so both read this instead of the feature re-rendering them
export const headerPanelSignal = (): Signal<boolean> => {
  const open = signal(false);
  panels.push(open);

  return open;
};

// Whether one is open, without subscribing: for features that keep still while it is (the sticky header)
export const anyHeaderPanelOpen = (): boolean => panels.some((open) => open.peek());

export const closeHeaderPanels = (): void => batch(() => panels.forEach((open) => (open.value = false)));

// A panel's icon opens and closes it, as the site's gamer toggle does its own. Only one is open at a time
export const toggleHeaderPanel = (panel: Signal<boolean>): void =>
  batch(() => {
    const open = !panel.peek();
    closeHeaderPanels();
    panel.value = open;
  });
