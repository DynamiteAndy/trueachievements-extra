import { parseStoredJson } from './stored-json';

interface Change {
  // A setting's saved value. A stored() value is noted without it, as the guide picks can grow large, or with
  // noteLargeChange
  value?: unknown;
  at: number;
}

// The last change to each setting and stored() value, and when, for pages Back returns to (followChangesOnReturn). In the
// site's localStorage, which a page shown again reads afresh; the dev and release scripts share it, so each has its own
const changesKey = (): string => `ta-x:setting-changes:${GM_info.script.name}`;

export const notedChanges = (): Record<string, Change> => {
  try {
    return (parseStoredJson(changesKey(), localStorage.getItem(changesKey()) ?? '') ?? {}) as Record<string, Change>;
  } catch {
    // The browser blocks the site's data
    return {};
  }
};

export const noteChange = (key: string, value?: unknown): void => {
  try {
    localStorage.setItem(changesKey(), JSON.stringify({ ...notedChanges(), [key]: { value, at: Date.now() } }));
  } catch {
    // Blocked or full: only a page Back returns to misses the change
  }
};

const largeValueKey = (key: string): string => `${changesKey()}:${key}`;

// Notes a change whose value is too large for the notes above, which every setting's change rewrites: the value goes
// under a key of its own. One that can't be kept leaves the change noted without it
export const noteLargeChange = (key: string, value: string): void => {
  try {
    localStorage.setItem(largeValueKey(key), value);
  } catch {
    try {
      // An older value would be taken for this one
      localStorage.removeItem(largeValueKey(key));
    } catch {
      // The browser blocks the site's data
    }
  }

  noteChange(key);
};

// The value of the last change noteLargeChange noted, or null when it couldn't be kept
export const notedLargeValue = (key: string): string | null => {
  try {
    return localStorage.getItem(largeValueKey(key));
  } catch {
    return null;
  }
};
