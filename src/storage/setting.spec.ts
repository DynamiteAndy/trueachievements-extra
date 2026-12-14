import { effect } from '@preact/signals';
import { logger } from '@ta-x-lib';
import { useFakeTimers } from '@ta-x-test';

import { followChangesOnReturn, reloadIfLeftWaiting, reloadOnReturn, reloadSettings, setting } from './setting';
import { stored } from './stored';

describe('storage/setting', () => {
  // Each test's settings get their own keys, so they don't meet the app's settings
  let id = 0;
  const key = (): string => `test-setting-${(id += 1)}`;

  test("starts from its stored value, or its default when there's none", () => {
    const stored = key();
    GM_setValue(stored, true);

    expect(setting(stored, false).value).toBe(true);
    expect(setting(key(), false).value).toBe(false);
    expect(setting(key(), 'asc').value).toBe('asc');
    expect(setting(key(), null).value).toBeNull();
  });

  test('keeps a list as a JSON string', () => {
    const list = key();
    GM_setValue(list, '["game","product"]');

    expect(setting(list, ['product']).value).toEqual(['game', 'product']);
    expect(setting(key(), ['product', 'game']).value).toEqual(['product', 'game']);

    const saved = setting(key(), [] as string[]);
    saved.value = ['a', 'b'];
    expect(GM_getValue(saved.key)).toBe('["a","b"]');
  });

  test.each([
    ['not JSON', '["game",', 1],
    ['not a list', '{"game":true}', 0],
    ['not a list of strings', '[1,2]', 0]
  ])("starts from its default when a stored list is %s, and says so if it can't be read", (_, stored, warns) => {
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const list = key();
    GM_setValue(list, stored);

    expect(setting(list, ['product']).value).toEqual(['product']);
    expect(warn).toHaveBeenCalledTimes(warns);
  });

  test('follows a bad list from another tab as its default', () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const list = setting(key(), ['product']);
    list.value = ['game'];

    GM_setValue(list.key, 'not json');

    expect(list.value).toEqual(['product']);
  });

  test('saves a new value under its key', () => {
    const saved = setting(key(), false);

    saved.value = true;

    expect(GM_getValue(saved.key)).toBe(true);
  });

  test("doesn't write when it's created or read", () => {
    const write = vi.spyOn(globalThis, 'GM_setValue');

    const read = setting(key(), 'Gamer');
    expect(read.value).toBe('Gamer');
    expect(read.peek()).toBe('Gamer');

    expect(write).not.toHaveBeenCalled();
  });

  test('follows a change made elsewhere (another tab), without writing it back', () => {
    const followed = setting(key(), false);
    const list = setting(key(), [] as string[]);

    GM_setValue(followed.key, true);
    GM_setValue(list.key, '["keyword"]');

    expect(followed.value).toBe(true);
    expect(list.value).toEqual(['keyword']);

    const write = vi.spyOn(globalThis, 'GM_setValue');
    GM_setValue(followed.key, true);
    // Only the call above: the unchanged value isn't saved again
    expect(write).toHaveBeenCalledExactlyOnceWith(followed.key, true);
  });

  test('still saves its later changes after an effect threw on a change made elsewhere', () => {
    const followed = setting(key(), false);
    onTestFinished(
      effect(() => {
        if (followed.value) {
          throw new Error('effect failed');
        }
      })
    );
    expect(() => GM_setValue(followed.key, true)).toThrow('effect failed');

    followed.value = false;

    expect(GM_getValue(followed.key)).toBe(false);
  });

  test('goes back to its default when its stored value is cleared elsewhere', () => {
    const removed = setting(key(), 'all');
    removed.value = 'mine';

    GM_setValue(removed.key, null);

    expect(removed.value).toBe('all');
  });

  test('reads its stored value again, and listens again, when reloaded (tests clear storage between tests)', () => {
    const reloaded = setting(key(), false);
    localStorage.setItem(reloaded.key, 'true');
    expect(reloaded.value).toBe(false);

    reloadSettings();
    expect(reloaded.value).toBe(true);

    GM_setValue(reloaded.key, false);
    expect(reloaded.value).toBe(false);
  });

  describe('on a page Back shows as it was left', () => {
    // As Tampermonkey treats such a page: it hears of no change, and reads its old values
    const deafSetting = <T>(name: string, defaultValue: T) => {
      vi.spyOn(globalThis, 'GM_addValueChangeListener').mockReturnValueOnce(0);
      return setting(name, defaultValue);
    };
    const show = (persisted: boolean): boolean =>
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
    const leave = (): boolean => window.dispatchEvent(new Event('pagehide'));

    beforeEach(() => {
      const add = vi.spyOn(window, 'addEventListener');
      followChangesOnReturn();
      const added = add.mock.calls as unknown as [string, EventListener][];
      onTestFinished(() => added.forEach(([type, listener]) => window.removeEventListener(type, listener)));
    });

    test('takes up what other pages saved meanwhile, so saving a list keeps their entries', () => {
      const name = key();
      const flag = key();
      const otherList = setting(name, [] as string[]);
      const otherToggle = setting(flag, false);
      const list = deafSetting(name, [] as string[]);
      const toggle = deafSetting(flag, false);
      leave();
      otherList.value = ['other page'];
      otherToggle.value = true;
      expect(list.value).toEqual([]);

      show(false);
      expect(list.value).toEqual([]);

      show(true);
      expect(list.value).toEqual(['other page']);
      expect(toggle.value).toBe(true);

      list.value = [...list.value, 'this page'];
      expect(GM_getValue(name)).toBe('["other page","this page"]');
    });

    test('leaves a setting nobody changed since as it is', () => {
      useFakeTimers({ toFake: ['Date'] });
      const name = key();
      const other = setting(name, [] as string[]);
      const list = deafSetting(name, [] as string[]);
      other.value = ['an older note'];
      vi.advanceTimersByTime(1000);
      leave();

      show(true);

      expect(list.value).toEqual([]);
    });

    test("takes up nothing saved by another copy of the script (dev and release share the site's storage)", () => {
      const name = key();
      const other = setting(name, false);
      const toggle = deafSetting(name, false);
      const ownName = GM_info.script.name;
      onTestFinished(() => {
        GM_info.script.name = ownName;
      });
      leave();
      GM_info.script.name = 'Another copy';
      other.value = true;
      GM_info.script.name = ownName;

      show(true);

      expect(toggle.value).toBe(false);
    });

    describe('with a stored value the page changes', () => {
      const links = stored<string[]>('test-stored-links', []);
      const picks = stored<string[]>('test-stored-picks', []);
      let replace: ReturnType<typeof vi.spyOn>;

      beforeEach(() => {
        useFakeTimers({ toFake: ['Date'] });
        window.history.replaceState(null, '', '/a1/achievement?gamerid=1#comments');
        replace = vi.spyOn(window.location, 'replace').mockImplementation(() => {});
        reloadOnReturn([links.key]);
      });

      afterEach(() => {
        document.querySelector('meta[name=referrer]')?.remove();
      });

      test('loads the page again, without its #, when another page changed it since', () => {
        leave();
        links.set(['other page']);

        show(false);
        expect(replace).not.toHaveBeenCalled();

        show(true);
        expect(replace).toHaveBeenCalledExactlyOnceWith('/a1/achievement?gamerid=1');
      });

      test('loads the page again when it was left waiting for another tab, and not once that had ended', () => {
        const stopWaiting = reloadIfLeftWaiting();
        leave();
        // Ending before the page hears it was returned to changes nothing: what it read by then is old
        stopWaiting();
        show(true);
        expect(replace).toHaveBeenCalledOnce();

        leave();
        show(true);
        expect(replace).toHaveBeenCalledOnce();
      });

      test('sends no referrer, so the page counts as a fresh arrival and takes its default status', () => {
        const referrerPolicy = (): string | undefined =>
          document.querySelector<HTMLMetaElement>('meta[name=referrer]')?.content;
        let policyWhenLoading: string | undefined;
        replace.mockImplementation(() => {
          policyWhenLoading = referrerPolicy();
        });
        leave();
        links.set(['other page']);

        expect(referrerPolicy()).toBeUndefined();
        show(true);

        expect(policyWhenLoading).toBe('no-referrer');
      });

      test("doesn't when it was changed before the page was left, or only another value was since", () => {
        links.set(['this page']);
        vi.advanceTimersByTime(1000);
        leave();
        picks.set(['other page']);

        show(true);

        expect(replace).not.toHaveBeenCalled();
      });
    });

    describe('with a stored value the page follows', () => {
      const name = 'test-stored-followed';
      const followed = stored<string[]>(name, []);
      const takenUp = vi.fn<() => void>();
      let replace: ReturnType<typeof vi.spyOn>;

      beforeEach(() => {
        useFakeTimers({ toFake: ['Date'] });
        takenUp.mockReset();
        replace = vi.spyOn(window.location, 'replace').mockImplementation(() => {});
        followed.followOnReturn(takenUp);
      });

      afterEach(() => {
        document.querySelector('meta[name=referrer]')?.remove();
      });

      // What GM_getValue still gives the page: the value it was left with
      const forget = (value: string[]): void => GM_setValue(name, JSON.stringify(value));

      test('takes up what another page saved meanwhile, without loading again', () => {
        followed.set(['this page']);
        vi.advanceTimersByTime(1000);
        leave();
        followed.set(['this page', 'other page']);
        forget(['this page']);
        takenUp.mockImplementation(() => expect(followed.get()).toEqual(['this page', 'other page']));

        show(true);

        expect(takenUp).toHaveBeenCalledOnce();
        expect(followed.get()).toEqual(['this page', 'other page']);
        expect(replace).not.toHaveBeenCalled();
      });

      test('leaves it as it is when nobody changed it since', () => {
        followed.set(['this page']);
        vi.advanceTimersByTime(1000);
        leave();

        show(true);

        expect(takenUp).not.toHaveBeenCalled();
        expect(replace).not.toHaveBeenCalled();
      });

      test("loads the page again when the new value couldn't be noted, rather than take up an older one", () => {
        followed.set(['an older value']);
        vi.advanceTimersByTime(1000);
        leave();
        const real = localStorage;
        const full = vi.spyOn(globalThis, 'localStorage', 'get').mockReturnValue({
          getItem: (name: string) => real.getItem(name),
          removeItem: (name: string) => real.removeItem(name),
          setItem: (name: string, value: string) => {
            if (name.startsWith('ta-x:') && value.includes('a newer value')) {
              throw new DOMException('full', 'QuotaExceededError');
            }

            real.setItem(name, value);
          }
        } as unknown as Storage);
        followed.set(['a newer value']);
        full.mockRestore();

        show(true);

        expect(takenUp).not.toHaveBeenCalled();
        expect(replace).toHaveBeenCalledOnce();
      });
    });

    test("saves as usual when the browser blocks the site's data", () => {
      const saved = setting(key(), false);
      // The stand-in for Tampermonkey's storage is kept in it too
      const save = vi.spyOn(globalThis, 'GM_setValue').mockImplementation(() => {});
      const blocked = vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
        throw new Error('blocked');
      });

      saved.value = true;
      leave();
      show(true);

      expect(save).toHaveBeenCalledExactlyOnceWith(saved.key, true);
      expect(saved.value).toBe(true);
      expect(blocked).toHaveBeenCalled();
    });
  });
});
