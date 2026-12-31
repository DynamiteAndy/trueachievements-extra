// Dev builds only. How one tab runs the script, for a check, a capture or a replay: `ta-x-preset` in the tab's
// sessionStorage holds a JSON preset, which lasts through reloads until the key goes or the tab closes:
//
//   sessionStorage.setItem('ta-x-preset', '{"base":"off","set":{"allPages.stickyHeader.enabled":true}}')
//
// - `base` and `set`: the settings the script runs with (settings-preset.ts).
// - `script: "off"`: no copy of the script runs (script-off.ts), so it takes no settings.
// - `capture: true`: capture mode, with the script off or running (capture/capture-mode.tsx).
//
// A preset that can't be read throws, which stops the script on the page: a check never runs with anything other than
// what it asked for
export const tabPresetKey = 'ta-x-preset';

const bases = ['off', 'saved', 'all'] as const;

export type Base = (typeof bases)[number];

export interface TabPreset {
  scriptOff: boolean;
  capture: boolean;
  settings?: { base: Base; set: Record<string, unknown> };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isBase = (value: unknown): value is Base => bases.some((base) => base === value);

export const readTabPreset = (): TabPreset | undefined => {
  const json = sessionStorage.getItem(tabPresetKey);
  if (json === null) {
    return undefined;
  }

  const refuse = (reason: string): never => {
    throw new Error(`${tabPresetKey}: ${reason}: ${json}`);
  };

  const preset: unknown = JSON.parse(json);
  if (!isObject(preset)) {
    return refuse('needs an object');
  }

  const { script, capture = false, base, set, ...others } = preset;
  if (Object.keys(others).length) {
    return refuse(`takes no ${Object.keys(others).join(', ')}`);
  }
  if (script !== undefined && script !== 'off') {
    return refuse('script can only be off');
  }
  if (typeof capture !== 'boolean') {
    return refuse('capture is true or false');
  }

  const scriptOff = script === 'off';
  if (base === undefined && set === undefined && (scriptOff || capture)) {
    return { scriptOff, capture };
  }
  if (scriptOff) {
    return refuse('takes no settings with the script off');
  }
  if (!isBase(base) || !isObject(set ?? {})) {
    return refuse(`needs a base (${bases.join(', ')}) and, if any, set`);
  }

  return { scriptOff, capture, settings: { base, set: (set ?? {}) as Record<string, unknown> } };
};
