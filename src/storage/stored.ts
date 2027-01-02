import { noteChange, noteLargeChange } from './change-notes';
import { takeUpOnReturn } from './setting';
import { parseStoredJson } from './stored-json';

// One value a feature keeps in Tampermonkey storage under its key, as JSON: setting() is for settings (signals the
// settings menu changes), this for a feature's own data. Declare each key in stored-values.spec.ts, and change its
// format with a migration (migrations.ts), so reading it needn't cope with an old one. A page that changes part of one
// calls reloadOnReturn (setting.ts) with its key, or followOnReturn where loading again would lose what's typed there.
interface Stored<T> {
  readonly key: string;
  // The stored value, or the default when the key isn't stored (or can't be read)
  get: () => T;
  set: (value: T) => void;
  delete: () => void;
  // Has a page Back or Forward returns to take up the other pages' changes, then call this. Call it before the page
  // reads or saves the value, as it's what has the new value noted for them. Returns the stop
  followOnReturn: (onTakenUp: () => void) => () => void;
}

export const stored = <T>(key: string, defaultValue: T): Stored<T> => {
  let followed = false;

  return {
    key,
    get: () => {
      const value = parseStoredJson(key, GM_getValue(key, ''));

      return value === undefined ? defaultValue : (value as T);
    },
    set: (value) => {
      const json = JSON.stringify(value);
      GM_setValue(key, json);

      if (followed) {
        noteLargeChange(key, json);
      } else {
        noteChange(key);
      }
    },
    delete: () => GM_deleteValue(key),
    followOnReturn: (onTakenUp) => {
      followed = true;

      return takeUpOnReturn(key, (json) => {
        // GM_getValue still gives this page the value it was left with, until it saves one itself
        GM_setValue(key, json);
        onTakenUp();
      });
    }
  };
};
