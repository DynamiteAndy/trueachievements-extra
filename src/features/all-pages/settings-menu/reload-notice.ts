import { effect } from '@preact/signals';
import { isAppliedLive, settingsList } from '@ta-x-storage';
import { showToast } from '@ta-x-ui';

import type { Setting } from '@ta-x-storage';

import { settingsMenuOpen } from './settings-menu-open';

export const reloadNotice = 'Reload the page to apply your changes.';
// The default filters apply only when a page is opened afresh: a reload keeps the filter the page is on
export const arrivalNotice = 'Default filters apply the next time you open the page.';

// The settings that don't apply as they change, as the features list them
export interface SettingsAppliedLater {
  // Read as the page loads, or used by what it has already fetched, so a change needs a reload
  onReload: readonly Setting[];
  // The default filters: they apply only when a page is opened afresh
  onArrival: readonly Setting[];
}

// Every setting's value but those a feature on this page applies live (storage's applyLive: the DLC override, while it
// switches nothing that waits), to tell which changed while the menu was open
const snapshot = (): Map<Setting, string> =>
  new Map(
    settingsList()
      .filter(({ setting }) => !isAppliedLive(setting))
      .map(({ setting }) => [setting, JSON.stringify(setting.peek())])
  );

// What to say about the settings that changed: reload, open the page again (the default filters), both, or nothing ('')
// when they all apply live, whichever page they're for
const noticeFor = (changed: Setting[], { onReload, onArrival }: SettingsAppliedLater): string =>
  [
    changed.some((setting) => onReload.includes(setting)) && reloadNotice,
    changed.some((setting) => onArrival.includes(setting)) && arrivalNotice
  ]
    .filter(Boolean)
    .join(' ');

let stop: (() => void) | undefined;

// Most settings apply as they change. When the menu closes after one that doesn't (`appliedLater`, the features' lists)
// changed, a toast says when it will, once on closing, as plain text
export const watchForChanges = (appliedLater: SettingsAppliedLater): void => {
  // Only one watcher, however many times the feature starts
  stop?.();

  let openedWith: Map<Setting, string> | undefined;

  stop = effect(() => {
    if (settingsMenuOpen.value) {
      openedWith = snapshot();
      return;
    }

    const text =
      openedWith &&
      noticeFor(
        [...openedWith].filter(([setting, was]) => JSON.stringify(setting.peek()) !== was).map(([setting]) => setting),
        appliedLater
      );
    if (text) {
      showToast({ text, type: 'info', timeoutMs: 5000 });
    }

    openedWith = undefined;
  });
};
