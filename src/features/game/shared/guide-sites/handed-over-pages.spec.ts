import * as storage from '@ta-x-storage';
import { setHtml, setSettings, useFakeTimers } from '@ta-x-test';

import { handOverImportedGuides, importGuidesFrom } from '../../extra-guides/imported-guides';
import { readGuidePage } from '../../extra-guides/read-guide-page';

import { giveUpImportAfter, handedOverTabStays, importTabUrl, readPageUrl } from './handed-over-pages';
import { giveUpImportTab } from './link-imports';

describe('game/shared/guide-sites/handed-over-pages', () => {
  const guideUrl = 'https://psnprofiles.com/guide/24224-tunic-trophy-guide';
  const openPage = (url: string): void => setHtml('@ta-x-test-views/psnprofiles-guide/tunic.html', { url });

  beforeEach(() => {
    useFakeTimers();
    vi.spyOn(window, 'close').mockImplementation(() => undefined);
  });

  test('should close a tab an import opened a while after its page is handed over', () => {
    openPage(importTabUrl(guideUrl));

    handOverImportedGuides(guideUrl, []);

    // The importing page, if it's still there, stores the guides and closes the tab first
    vi.advanceTimersByTime(handedOverTabStays - 1);
    expect(window.close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(window.close).toHaveBeenCalledOnce();
  });

  test("should close a tab an import opened whose page is never handed over, once the import's time is up", () => {
    openPage(importTabUrl(guideUrl));

    giveUpImportTab();

    vi.advanceTimersByTime(giveUpImportAfter - 1);
    expect(window.close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(window.close).toHaveBeenCalledOnce();
  });

  test.each([guideUrl, `${guideUrl}#overview`])('should never close a tab the user opened at %s', (url) => {
    openPage(url);

    giveUpImportTab();
    handOverImportedGuides(url, []);

    vi.advanceTimersByTime(giveUpImportAfter * 2);
    expect(window.close).not.toHaveBeenCalled();
  });

  test('should leave a marked address the user opens again later alone', () => {
    useFakeTimers({ toFake: ['setTimeout', 'Date'] });
    const url = importTabUrl(guideUrl);
    vi.advanceTimersByTime(giveUpImportAfter);
    openPage(url);

    giveUpImportTab();
    handOverImportedGuides(url, []);

    vi.advanceTimersByTime(giveUpImportAfter * 2);
    expect(window.close).not.toHaveBeenCalled();
    expect(readPageUrl()).toBe(guideUrl);
  });

  test('should have the importing page load again if left before the import ends, only until then', async () => {
    const stopWaiting = vi.fn();
    const reloadIfLeftWaiting = vi.spyOn(storage, 'reloadIfLeftWaiting').mockReturnValue(stopWaiting);
    const giveUp = new AbortController();

    const importing = importGuidesFrom(guideUrl, giveUp.signal);
    expect(reloadIfLeftWaiting).toHaveBeenCalledOnce();
    expect(stopWaiting).not.toHaveBeenCalled();

    giveUp.abort();
    await importing;
    expect(stopWaiting).toHaveBeenCalledOnce();
  });

  test('should hand the same guides over from a tab an import opened as from one the user did', async () => {
    setSettings({ 'game.extraGuides.showPsnProfilesGuides': true });
    const handedOver = async (url: string): Promise<unknown> => {
      openPage(url);
      await readGuidePage();
      const [key] = GM_listValues().filter((name) => name.startsWith('importedGuides:'));

      return { key, guides: GM_getValue(key) };
    };

    const fromUser = await handedOver(guideUrl);
    expect(readPageUrl()).toBe(guideUrl);

    expect(await handedOver(importTabUrl(guideUrl))).toEqual(fromUser);
    expect(readPageUrl()).toBe(guideUrl);
  });
});
