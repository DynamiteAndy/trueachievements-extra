import { logger } from '@ta-x-lib';
import { reloadSettings, settings, settingsList } from '@ta-x-storage';

import { applySettingsPreset } from './settings-preset';
import { tabPresetKey } from './tab-preset';

describe('settings-preset', () => {
  const { stickyHeader, giveawayAutoOptIn, fallbacks } = settings.allPages;

  const apply = (preset: unknown): void => {
    sessionStorage.setItem(tabPresetKey, JSON.stringify(preset));
    applySettingsPreset();
  };

  const spyOnWarn = () => vi.spyOn(logger, 'warn').mockImplementation(() => {});
  let warn: ReturnType<typeof spyOnWarn>;

  beforeEach(() => {
    warn = spyOnWarn();
  });

  test('should leave the settings as stored without the key', () => {
    stickyHeader.enabled.value = true;

    applySettingsPreset();

    expect(stickyHeader.enabled.peek()).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  test('should apply the preset as the dev build loads it', async () => {
    sessionStorage.setItem(tabPresetKey, JSON.stringify({ base: 'all' }));
    vi.resetModules();
    vi.spyOn((await import('@ta-x-lib')).logger, 'warn').mockImplementation(() => {});

    await import('./settings-preset');

    const storage = await import('@ta-x-storage');
    expect(storage.settings.allPages.stickyHeader.enabled.peek()).toBe(true);
  });

  test('should turn every on/off setting off but the ones named, the rest at their defaults', () => {
    settings.news.sales.autoSortByOrder.value = 'desc';

    apply({ base: 'off', set: { 'allPages.stickyHeader.enabled': true } });

    const on = settingsList().filter(({ setting }) => setting.peek() === true);
    expect(on.map(({ path }) => path)).toEqual(['allPages.stickyHeader.enabled']);
    expect(settings.news.sales.autoSortByOrder.peek()).toBe('asc');
  });

  test('should turn every on/off setting on but those that act on the account by themselves, unless named', () => {
    const { restartAutosave } = settings.staff.walkthrough.editWalkthroughPage;
    apply({ base: 'all' });

    const off = settingsList().filter(({ setting }) => setting.peek() === false);
    expect(off.map(({ path }) => path).sort()).toEqual([giveawayAutoOptIn.key, restartAutosave.key].sort());

    apply({ base: 'all', set: { [giveawayAutoOptIn.key]: true, [restartAutosave.key]: true } });
    expect(giveawayAutoOptIn.peek()).toBe(true);
    expect(restartAutosave.peek()).toBe(true);
  });

  test('should start from the stored settings when asked', () => {
    stickyHeader.enabled.value = true;

    apply({ base: 'saved', set: { 'forum.threadFilterKeywords': ['sale'] } });

    expect(stickyHeader.enabled.peek()).toBe(true);
    expect(fallbacks.backgroundTab.peek()).toBe(true);
    expect(settings.forum.threadFilterKeywords.peek()).toEqual(['sale']);
  });

  test('should start from a stored setting still under its old name', () => {
    GM_setValue('game.challenges.overrideAchievementsIndividualProgress', true);

    apply({ base: 'saved' });

    expect(settings.game.challenges.overrideAchievementsPageSettings.peek()).toBe(true);
  });

  test("should save nothing, ignore other tabs' changes, and hold through the migrations' reload", () => {
    apply({ base: 'off' });

    stickyHeader.enabled.value = true;
    expect(stickyHeader.enabled.peek()).toBe(true);
    expect(GM_getValue(stickyHeader.enabled.key)).toBeUndefined();

    GM_setValue(settings.allPages.emojis.key, true);
    expect(settings.allPages.emojis.peek()).toBe(false);

    reloadSettings();
    expect(settings.allPages.emojis.peek()).toBe(false);
  });

  test.each([
    ['an unknown setting', { base: 'off', set: { 'allPages.nope': true } }, 'no setting is called allPages.nope'],
    ['a value of the wrong kind', { base: 'off', set: { 'allPages.emojis': 'yes' } }, 'can\'t be "yes"']
  ])('should throw for %s, changing nothing', (_, preset, message) => {
    stickyHeader.enabled.value = true;

    expect(() => apply(preset)).toThrow(message);
    expect(stickyHeader.enabled.peek()).toBe(true);
  });
});
