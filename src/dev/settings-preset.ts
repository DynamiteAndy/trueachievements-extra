// Dev builds only (the dev entry runs this before the script; the release build never includes it).
//
// One tab's settings, whatever is stored: the `base` and `set` of its preset (tab-preset.ts), applied before any feature
// starts. `base` is what every setting starts from, and `set` changes single ones by their path (settings-tree.ts):
//
// - `off`: every on/off setting off, the rest at their defaults.
// - `saved`: as stored, once the migrations have run.
// - `all`: every on/off setting on but those in `neverByAll`, the rest at their defaults.
//
// No setting's change is saved, and other tabs' changes are ignored (holdSettings)
import { logger } from '@ta-x-lib';
import { holdSettings, runMigrations, settings, settingsList } from '@ta-x-storage';

import { readTabPreset, tabPresetKey } from './tab-preset';

// These act on the gamer's account by themselves, so each is on only when the preset names it
const neverByAll = new Set<string>([
  settings.allPages.giveawayAutoOptIn.key,
  settings.staff.walkthrough.editWalkthroughPage.restartAutosave.key
]);

const fits = (value: unknown, defaultValue: unknown): boolean => {
  if (Array.isArray(defaultValue)) {
    return Array.isArray(value) && value.every((item) => typeof item === 'string');
  }

  return defaultValue === null ? value === null || typeof value === 'string' : typeof value === typeof defaultValue;
};

export const applySettingsPreset = (): void => {
  const preset = readTabPreset()?.settings;
  if (!preset) {
    return;
  }

  const { base, set } = preset;
  const list = settingsList();

  Object.entries(set).forEach(([path, value]) => {
    const named = list.find((entry) => entry.path === path);
    if (!named) {
      throw new Error(`${tabPresetKey}: no setting is called ${path}`);
    }
    if (!fits(value, named.setting.defaultValue)) {
      throw new Error(`${tabPresetKey}: ${path} can't be ${JSON.stringify(value)}`);
    }
  });

  // Held settings don't read storage again, so a renamed one has to be under its new key by now
  if (base === 'saved') {
    runMigrations();
  }

  const baseValue = ({ path, setting }: (typeof list)[number]): unknown => {
    if (base === 'saved') {
      return setting.peek();
    }

    return typeof setting.defaultValue === 'boolean' ? base === 'all' && !neverByAll.has(path) : setting.defaultValue;
  };

  holdSettings(new Map(list.map((entry) => [entry.path, entry.path in set ? set[entry.path] : baseValue(entry)])));
  logger.warn('settings-preset', `this tab's settings are held at ${JSON.stringify(preset)}, and none are saved`);
};

applySettingsPreset();
