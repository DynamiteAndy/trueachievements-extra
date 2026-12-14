import { blockedFetch } from '@ta-x-fetch';
import { required, setSettings } from '@ta-x-test';
import { toastMessage } from '@ta-x-ui';
import { render } from 'preact';

import fallbacks from '.';

describe('fallbacks', () => {
  const url = 'https://www.trueachievements.com/gamer/Gamertag/wishlist?sale=1';

  beforeEach(() => {
    blockedFetch.value = null;
    toastMessage.value = null;
  });

  // The toast's message, rendered
  const toastText = (): HTMLElement => {
    const container = document.createElement('div');
    render(required(toastMessage.value).text, container);

    return container;
  };

  test('should say nothing while no page is blocked', () => {
    onTestFinished(fallbacks());

    expect(toastMessage.value).toBeNull();
  });

  test('should warn about a blocked page until dismissed, linking it in a new tab by its address', () => {
    onTestFinished(fallbacks());

    blockedFetch.value = { url, triedTab: false };

    expect(toastMessage.value?.type).toBe('warning');
    expect(toastMessage.value?.untilDismissed).toBe(true);
    const link = required(toastText().querySelector('a'));
    expect(link.getAttribute('href')).toBe(url);
    expect(link.target).toBe('_blank');
    expect(link.textContent).toBe('/gamer/Gamertag/wishlist?sale=1');
  });

  test('should point to the setting while it is off', () => {
    setSettings({ 'allPages.fallbacks.backgroundTab': false });
    onTestFinished(fallbacks());

    blockedFetch.value = { url, triedTab: false };

    expect(toastText().textContent).toContain('turn on Load Blocked Pages In A Background Tab');
  });

  test("should not point to the setting when it's on but no tab was tried, as for a request a tab can't make", () => {
    setSettings({ 'allPages.fallbacks.backgroundTab': true });
    onTestFinished(fallbacks());

    blockedFetch.value = { url, triedTab: false };

    expect(toastText().textContent).toContain('Open it to pass the check, then reload.');
    expect(toastText().textContent).not.toContain('turn on Load Blocked Pages In A Background Tab');
  });

  test('should say the background tab failed too, without pointing to the setting', () => {
    onTestFinished(fallbacks());

    blockedFetch.value = { url, triedTab: true };

    expect(toastText().textContent).toContain('even in a background tab');
    expect(toastText().textContent).not.toContain('turn on Load Blocked Pages In A Background Tab');
  });

  test('should warn about a page blocked before it started', () => {
    blockedFetch.value = { url, triedTab: false };

    onTestFinished(fallbacks());

    expect(required(toastText().querySelector('a')).getAttribute('href')).toBe(url);
  });

  test('should warn again about the same page blocked again', () => {
    onTestFinished(fallbacks());
    blockedFetch.value = { url, triedTab: false };
    const first = toastMessage.value;

    blockedFetch.value = { url, triedTab: false };

    expect(toastMessage.value).not.toBe(first);
  });

  test('should stop warning once stopped', () => {
    fallbacks()();

    blockedFetch.value = { url, triedTab: false };

    expect(toastMessage.value).toBeNull();
  });
});
