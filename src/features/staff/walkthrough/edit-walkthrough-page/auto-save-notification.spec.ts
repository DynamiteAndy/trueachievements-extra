import { httpIntercept } from '@ta-x-fetch';
import { isAppliedLive, settings } from '@ta-x-storage';
import {
  changeSettingLive,
  readRecording,
  recordedResponse,
  recordedUrl,
  required,
  setSettings,
  stubPageFetch
} from '@ta-x-test';
import { toastMessage } from '@ta-x-ui';

import { autoSaveNotification } from './auto-save-notification';

describe('staff/walkthrough/edit-walkthrough-page/auto-save-notification', () => {
  // The site's answer to an autosave, and to another of its requests (the gamer header, which every page loads)
  const autoSave = required(readRecording('@ta-x-test-views/staff-edit-walkthrough-page/auto-save.json')[0]);
  const gamerHeader = required(readRecording('@ta-x-test-views/news-article/gamer-header.json')[0]);
  const autoSaveUrl = recordedUrl(autoSave);

  // Replaced before the feature registers its listener (which starts the interceptor), so the interceptor wraps the
  // stub rather than the stub replacing it. A failed autosave keeps the recorded answer's body, with the status the
  // site can't be made to give
  const respondWith = (status: number): void => {
    stubPageFetch(async (input) =>
      (input instanceof Request ? input.url : input.toString()).includes('gamerheader')
        ? recordedResponse(gamerHeader)
        : status === autoSave.status
          ? recordedResponse(autoSave)
          : recordedResponse({ ...autoSave, status })
    );
  };

  // Runs it, stopping it when the test ends
  const run = (): void => {
    onTestFinished(autoSaveNotification());
  };

  const signOut = (): void => {
    document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  };

  beforeEach(() => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.autoSaveNotification': true });
    document.cookie = 'GamerID=12345';
    onTestFinished(signOut);
  });

  test.each([
    { outcome: 'succeeds', status: 200, message: { text: 'Autosave successful.', type: 'success' } },
    { outcome: 'fails', status: 500, message: { text: 'Autosave failed.', type: 'danger' } }
  ])('should show a toast saying so when an autosave $outcome', async ({ status, message }) => {
    respondWith(status);

    run();
    await fetch(autoSaveUrl, { method: 'POST' });

    expect(toastMessage.value).toEqual(message);
  });

  test('should say so when an autosave fails because the connection dropped', async () => {
    stubPageFetch(async () => Promise.reject(new TypeError('Failed to fetch')));

    run();
    await expect(fetch(autoSaveUrl, { method: 'POST' })).rejects.toThrow('Failed to fetch');

    expect(toastMessage.value).toEqual({ text: 'Autosave failed.', type: 'danger' });
  });

  test('should say so when the site gets a page instead of the JSON it reads', async () => {
    stubPageFetch(async () => recordedResponse({ ...autoSave, contentType: 'text/html', body: '<html></html>' }));

    run();
    await fetch(autoSaveUrl, { method: 'POST' });

    expect(toastMessage.value).toEqual({ text: 'Autosave failed.', type: 'danger' });
  });

  // The site answers it as it does a signed-in one
  test('should say the user is signed out, not that the autosave worked, until they sign in again', async () => {
    respondWith(200);
    run();

    signOut();
    await fetch(autoSaveUrl, { method: 'POST' });
    expect(toastMessage.value).toEqual({
      text: "You're signed out. Sign in again in another tab before you press Save.",
      type: 'danger'
    });

    document.cookie = 'GamerID=12345';
    await fetch(autoSaveUrl, { method: 'POST' });
    expect(toastMessage.value).toEqual({ text: 'Autosave successful.', type: 'success' });
  });

  test('should ignore other requests', async () => {
    respondWith(200);

    run();
    await fetch(recordedUrl(gamerHeader), { method: 'POST', body: gamerHeader.requestBody });

    expect(toastMessage.value).toBeNull();
  });

  test('should apply live: on, off and on again from the menu, off giving the site its own fetch back', async () => {
    const { autoSaveNotification: setting } = settings.staff.walkthrough.editWalkthroughPage;
    setSettings({ 'staff.walkthrough.editWalkthroughPage.autoSaveNotification': false });
    respondWith(200);
    const sitesFetch = globalThis.fetch;
    run();

    await changeSettingLive(setting, true);
    expect(httpIntercept.intercepting).toBe(true);
    await fetch(autoSaveUrl, { method: 'POST' });
    expect(toastMessage.value).toEqual({ text: 'Autosave successful.', type: 'success' });

    toastMessage.value = null;
    await changeSettingLive(setting, false);
    expect(httpIntercept.intercepting).toBe(false);
    expect(globalThis.fetch).toBe(sitesFetch);
    await fetch(autoSaveUrl, { method: 'POST' });
    expect(toastMessage.value).toBeNull();

    await changeSettingLive(setting, true);
    await fetch(autoSaveUrl, { method: 'POST' });
    expect(toastMessage.value).toEqual({ text: 'Autosave successful.', type: 'success' });
  });

  // Registered, the settings menu's reload notice leaves the setting out (reload-notice.ts)
  test('should stop listening once stopped, registered as applied live until then', async () => {
    const { autoSaveNotification: setting } = settings.staff.walkthrough.editWalkthroughPage;
    respondWith(200);
    const stop = autoSaveNotification();
    expect(httpIntercept.intercepting).toBe(true);
    expect(isAppliedLive(setting)).toBe(true);

    stop();

    expect(httpIntercept.intercepting).toBe(false);
    expect(isAppliedLive(setting)).toBe(false);
  });
});
