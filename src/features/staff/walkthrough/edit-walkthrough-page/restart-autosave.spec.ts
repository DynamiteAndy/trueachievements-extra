import { httpIntercept } from '@ta-x-fetch';
import * as page from '@ta-x-page';
import { isAppliedLive, settings } from '@ta-x-storage';
import {
  changeSettingLive,
  readRecording,
  recordedResponse,
  recordedUrl,
  required,
  setSettings,
  stubPageFetch,
  useFakeTimers
} from '@ta-x-test';
import { toastMessage } from '@ta-x-ui';

import { autoSaveNotification } from './auto-save-notification';
import { restartAutosave } from './restart-autosave';
import { runAutosave } from './run-autosave';

describe('staff/walkthrough/edit-walkthrough-page/restart-autosave', () => {
  const { restartAutosave: setting } = settings.staff.walkthrough.editWalkthroughPage;
  const autoSave = required(readRecording('@ta-x-test-views/staff-edit-walkthrough-page/auto-save.json')[0]);
  const gamerHeader = required(readRecording('@ta-x-test-views/news-article/gamer-header.json')[0]);

  // Whether the connection is up: an autosave (the site's or ours) fails without it
  let online = true;

  const autosave = async (): Promise<void> => {
    await fetch(recordedUrl(autoSave), { method: 'POST' }).catch(() => undefined);
  };

  // Added scripts don't run here, so each one counts as an autosave tried, which the spec then sends itself
  const tried = (): number => vi.mocked(page.addPageScript).mock.calls.filter(([, fn]) => fn === runAutosave).length;

  beforeEach(() => {
    useFakeTimers();
    vi.spyOn(page, 'addPageScript');
    online = true;
    stubPageFetch(async (input) => {
      if (!online) {
        throw new TypeError('Failed to fetch');
      }
      const url = input instanceof Request ? input.url : input.toString();
      return recordedResponse(url.includes('gamerheader') ? gamerHeader : autoSave);
    });
    setSettings({ 'staff.walkthrough.editWalkthroughPage.restartAutosave': true });
  });

  // The change waits on a timer of its own, faked here
  const change = async (value: boolean): Promise<void> => {
    const changed = changeSettingLive(setting, value);
    await vi.advanceTimersByTimeAsync(1);
    await changed;
  };

  const run = (): void => {
    onTestFinished(restartAutosave());
  };

  test('should try again 30 seconds after each failure until one works, then leave it to the site', async () => {
    run();
    online = false;
    await autosave();

    await vi.advanceTimersByTimeAsync(29_999);
    expect(tried()).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(tried()).toBe(1);

    await autosave();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(tried()).toBe(2);

    online = true;
    await autosave();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(tried()).toBe(2);
  });

  test.each([
    ['an error', { ...autoSave, status: 500 }],
    [
      'a page to sign in instead of the JSON the site reads',
      { ...autoSave, contentType: 'text/html', body: '<html></html>' }
    ]
  ])('should try again after %s, once for failures close together', async (_name, answer) => {
    stubPageFetch(async () => recordedResponse(answer));
    run();
    await autosave();
    await vi.advanceTimersByTimeAsync(10_000);
    await autosave();

    await vi.advanceTimersByTimeAsync(29_999);
    expect(tried()).toBe(0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(tried()).toBe(1);
  });

  test('should not try again once another autosave has worked meanwhile', async () => {
    run();
    online = false;
    await autosave();
    online = true;
    await autosave();

    await vi.advanceTimersByTimeAsync(60_000);

    expect(tried()).toBe(0);
  });

  test('should leave other requests that fail alone', async () => {
    run();
    online = false;
    await fetch(recordedUrl(gamerHeader), { method: 'POST' }).catch(() => undefined);

    await vi.advanceTimersByTimeAsync(60_000);

    expect(tried()).toBe(0);
  });

  test('should work with the autosave notifications off, showing none', async () => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.autoSaveNotification': false });
    run();
    online = false;
    await autosave();

    await vi.advanceTimersByTimeAsync(30_000);

    expect(tried()).toBe(1);
    expect(toastMessage.value).toBeNull();
  });

  // Each reads the answer, which can only be read once
  test('should leave a good answer for the notifications and the page to read too', async () => {
    // Signed in, or the notifications say to sign in again
    document.cookie = 'GamerID=12345';
    onTestFinished(() => {
      document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });
    setSettings({ 'staff.walkthrough.editWalkthroughPage.autoSaveNotification': true });
    const toasts: unknown[] = [];
    onTestFinished(toastMessage.subscribe((message) => toasts.push(message)));
    run();
    onTestFinished(autoSaveNotification());

    const answer = await fetch(recordedUrl(autoSave), { method: 'POST' });

    await expect(answer.json()).resolves.toBeDefined();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(toasts.filter(Boolean)).toEqual([{ text: 'Autosave successful.', type: 'success' }]);
    expect(tried()).toBe(0);
  });

  test('should apply live, turning it off dropping a try still to come', async () => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.restartAutosave': false });
    run();
    expect(isAppliedLive(setting)).toBe(true);
    expect(httpIntercept.intercepting).toBe(false);

    await change(true);
    online = false;
    await autosave();
    await change(false);
    expect(httpIntercept.intercepting).toBe(false);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(tried()).toBe(0);
  });
});
