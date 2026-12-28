import { parseStoredJson } from './stored-json';

interface Change {
  // A setting's saved value; a stored() value is noted without it, as the guide picks can grow large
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
