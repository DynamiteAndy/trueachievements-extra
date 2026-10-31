// Tampermonkey's API for the stories, as the userscript's modules read it as soon as they load. Values live in memory
// for the page's life, so a story's settings change live (a checkbox) and start afresh on a reload
const values = new Map<string, unknown>();
const listeners = new Map<number, { key: string; listener: Tampermonkey.ValueChangeListener }>();
let nextListenerId = 1;

const notify = (key: string, oldValue: unknown, newValue: unknown): void =>
  [...listeners.values()]
    .filter((entry) => entry.key === key)
    .forEach(({ listener }) =>
      listener(key, oldValue as Tampermonkey.StorageValue, newValue as Tampermonkey.StorageValue, false)
    );

// A copy each way, as Tampermonkey stores values, so a story never changes a stored value in place
const copy = (value: unknown): unknown => (value === undefined ? undefined : structuredClone(value));

Object.assign(globalThis, {
  GM_getValue: (key: string, defaultValue?: unknown) => (values.has(key) ? copy(values.get(key)) : defaultValue),
  GM_setValue: (key: string, value: unknown) => {
    const oldValue = values.get(key);
    values.set(key, copy(value));
    notify(key, oldValue, copy(value));
  },
  GM_deleteValue: (key: string) => {
    const oldValue = values.get(key);
    if (values.delete(key)) {
      notify(key, oldValue, undefined);
    }
  },
  GM_listValues: () => [...values.keys()],
  GM_addValueChangeListener: (key: string, listener: Tampermonkey.ValueChangeListener) => {
    const id = nextListenerId++;
    listeners.set(id, { key, listener });
    return id;
  },
  GM_removeValueChangeListener: (id: number) => listeners.delete(id),
  GM_addStyle: (css: string) => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    return style;
  },
  GM_openInTab: (url: string) => window.open(url, '_blank'),
  GM_info: { script: { name: 'TrueAchievements Extra' } }
});

// A module, so its names stay its own (the specs' Tampermonkey mock uses the same ones)
export {};
