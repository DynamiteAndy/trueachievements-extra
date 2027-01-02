import { signal, type Signal } from '@preact/signals';
import { callAll } from '@ta-x-lib';

import { noteChange, notedChanges, notedLargeValue } from './change-notes';
import { parseStoredJson } from './stored-json';

// One setting: a signal holding its value, saved to Tampermonkey storage under its key when set, and following
// changes made in other tabs. Read .value in components (they re-render on change) and .peek() elsewhere.
export type Setting<T = unknown> = Signal<T> & {
  readonly key: string;
  readonly defaultValue: T;
};

// The values this page keeps its settings at, by key, whatever is stored (holdSettings)
let held: ReadonlyMap<string, unknown> | null = null;

// A setting whose default is a list is stored as a JSON string
const read = (key: string, defaultValue: unknown): unknown => {
  if (held?.has(key)) {
    return held.get(key);
  }

  return Array.isArray(defaultValue)
    ? decodeList(key, GM_getValue(key, ''), defaultValue)
    : GM_getValue(key, defaultValue);
};

// A stored list, or the default when it isn't stored or isn't a list of strings
const decodeList = (key: string, stored: unknown, defaultValue: unknown): unknown => {
  const list = parseStoredJson(key, stored);

  return Array.isArray(list) && list.every((item) => typeof item === 'string') ? list : defaultValue;
};

const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

// Each setting's reload: reads the stored value again and listens for other tabs' changes again (the specs clear both
// between tests)
const reloads: (() => void)[] = [];

// Each setting's way of taking up a value another page saved, by its key
const follows = new Map<string, (stored: unknown) => void>();

export const setting = <T>(key: string, defaultValue: T): Setting<T> => {
  // Named by its key, so a dev build's signal log (src/dev/signals-debug.ts) says which setting changed
  const value = signal(read(key, defaultValue), { name: key }) as Signal<T>;
  let listener: number | undefined;
  // While the value comes from storage (another tab, a reload), it isn't written back
  let fromStorage = true;

  const setFromStorage = (next: unknown): void => {
    if (same(value.peek(), next)) {
      return;
    }

    // Reset even when an effect throws, or every later change would go unsaved
    fromStorage = true;
    try {
      value.value = next as T;
    } finally {
      fromStorage = false;
    }
  };

  // Takes up a value another page saved
  const follow = (stored: unknown): void => {
    if (!held?.has(key)) {
      setFromStorage(Array.isArray(defaultValue) ? decodeList(key, stored, defaultValue) : (stored ?? defaultValue));
    }
  };

  const listen = (): void => {
    if (listener !== undefined) {
      GM_removeValueChangeListener(listener);
    }

    listener = GM_addValueChangeListener(key, (_name, _oldValue, newValue) => follow(newValue));
  };

  value.subscribe((next) => {
    if (!fromStorage && !held?.has(key)) {
      const stored = Array.isArray(next) ? JSON.stringify(next) : (next as Tampermonkey.StorageValue);
      GM_setValue(key, stored);
      noteChange(key, stored);
    }
  });
  fromStorage = false;
  listen();

  const result = Object.assign(value, { key, defaultValue }) as Setting<T>;
  follows.set(key, follow);
  reloads.push(() => {
    setFromStorage(read(key, defaultValue));
    listen();
  });

  return result;
};

// Every setting reads its stored value again and listens again: after the migrations changed storage, and in the specs
// after storage was cleared (test/mocks/settings.ts, before each test)
export const reloadSettings = (): void => callAll(reloads);

// Holds settings at these values on this page, by key: they're neither read from storage nor saved to it, and other
// tabs' changes to them are ignored. A change made on this page still applies here. Null lets them go. For dev builds
// (src/dev/settings-preset.ts)
export const holdSettings = (values: ReadonlyMap<string, unknown> | null): void => {
  held = values;
  reloadSettings();
};

// The keys of this page's stored() values that a change since it was left reloads it for (reloadOnReturn)
const reloadKeys = new Set<string>();

// Has this page load again when Back or Forward returns to it and another page changed one of these stored() values
// meanwhile: a value read there is still the old one, and saving it would undo the change. For the pages that change
// them only, as what's typed on a page that loads again is lost
export const reloadOnReturn = (keys: readonly string[]): void => keys.forEach((key) => reloadKeys.add(key));

// Each stored() value's way of taking up what another page saved, by its key (followOnReturn)
const storedFollows = new Map<string, (value: string) => void>();

// When this page was first left, once Back or Forward has returned to it. GM_getValue may give it an old value of
// anything changed since
let returnedFrom: number | null = null;

// Has this page take up another page's change to a stored() value when Back or Forward returns to it, rather than load
// again, which it does only when the new value couldn't be noted. A change it missed before this was called is taken up
// at once. Called by stored()'s followOnReturn, which notes them. Returns the stop
export const takeUpOnReturn = (key: string, takeUp: (value: string) => void): (() => void) => {
  storedFollows.set(key, takeUp);

  if (returnedFrom !== null && (notedChanges()[key]?.at ?? -1) >= returnedFrom) {
    const missed = notedLargeValue(key);

    if (missed === null) {
      openAgain();
    } else {
      takeUp(missed);
    }
  }

  return () => {
    storedFollows.delete(key);
  };
};

// What this page is waiting for another tab to send it
const waits = new Set<symbol>();

// Has this page load again when Back or Forward returns to it and it was left before the returned function was called:
// what it waits for may have been sent meanwhile, and it was told nothing of it
export const reloadIfLeftWaiting = (): (() => void) => {
  const wait = Symbol('wait');
  waits.add(wait);

  return () => {
    waits.delete(wait);
  };
};

// Opens this page again in place of itself, as a fresh arrival. Not reload(), which would send a form again on a page a
// form was sent to open. Without the #, which would only scroll, and with no referrer: this page as its own referrer
// would count as staying on it (isFreshArrival), so a default status would be lost with the filter the form had set
const openAgain = (): void => {
  const noReferrer = document.createElement('meta');
  noReferrer.name = 'referrer';
  noReferrer.content = 'no-referrer';
  document.head.append(noReferrer);

  window.location.replace(window.location.pathname + window.location.search);
};

// Back and Forward can show a page as it was left. Tampermonkey tells it nothing of what other pages saved meanwhile, and
// GM_getValue still gives it the old values, so a list saved there would undo their changes. So on its return it takes up
// the settings noted since it was left, and the stored() values it follows (followOnReturn), or loads again for the
// stored() values it asked to (reloadOnReturn), for a followed one noted without its value, or for what it was waiting on
// (reloadIfLeftWaiting)
export const followChangesOnReturn = (): void => {
  let leftAt = 0;
  let leftWaiting = false;

  window.addEventListener('pagehide', () => {
    leftAt = Date.now();
    leftWaiting = waits.size > 0;
  });
  window.addEventListener('pageshow', ({ persisted }) => {
    if (!persisted) {
      return;
    }

    returnedFrom ??= leftAt;
    const changes = Object.entries(notedChanges()).filter(([, { at }]) => at >= leftAt);

    const unread = ([key]: [string, unknown]): boolean =>
      reloadKeys.has(key) || (storedFollows.has(key) && notedLargeValue(key) === null);

    if (leftWaiting || changes.some(unread)) {
      openAgain();
      return;
    }

    callAll(
      changes.map(([key, { value }]) => () => {
        const large = storedFollows.has(key) ? notedLargeValue(key) : null;

        if (large === null) {
          follows.get(key)?.(value);
        } else {
          storedFollows.get(key)?.(large);
        }
      })
    );
  });
};

// Saves a new value to a setting: the settings menu's rows are given their setting as a prop, and assigning a prop's
// .value in a component is refused by lint (react immutability)
export const saveSetting = <T>(target: Setting<T>, value: T): void => {
  target.value = value;
};
