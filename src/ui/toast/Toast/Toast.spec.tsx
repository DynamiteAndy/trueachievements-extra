import { find, mountForTest, readFixtureDocument, required, setHtml, useFakeTimers } from '@ta-x-test';
import { act } from 'preact/test-utils';

import type { MountedRoot } from '@ta-x-page';

import styles from '../styles';
import { hideToast, showToast } from '../toast-message';

import { DEFAULT_TIMEOUT_MS, FADE_MS, Toast, type ToastMessage } from './Toast';

describe('Toast', () => {
  let root: MountedRoot;

  // The site's own toast, captured from /games.aspx.
  const siteToast = (): { wrap: Element; single: Element; heading: Element } => {
    const wrap = find('.jq-toast-wrap', readFixtureDocument('@ta-x-test-views/site-toast/game-added.html'));

    return { wrap, single: find('.jq-toast-single', wrap), heading: find('h2', wrap) };
  };

  const toast = (): HTMLElement | null => required(root.element).querySelector('.jq-toast-single');
  const show = async (message: ToastMessage): Promise<void> => {
    await act(() => {
      showToast(message);
    });
  };
  // Mounted for the test, and unmounted when it ends
  const mountToast = async (): Promise<void> => {
    // act() flushes the first render's effects (Preact runs effects after paint).
    await act(() => {
      root = mountForTest(<Toast />, document.body);
    });
  };
  const advance = async (ms: number): Promise<void> => {
    await act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  beforeEach(async () => {
    useFakeTimers();
    setHtml('@ta-x-test-views/empty.html');
    await mountToast();
  });

  test('should render an empty toast wrapper with the site classes and its style class', () => {
    const { wrap } = siteToast();

    // The site's own toast wrapper, and our hook
    expect([...required(root.element).classList]).toEqual([...wrap.classList, styles.toast]);
    expect(required(root.element).getAttribute('role')).toBe('status');
    expect(toast()).toBeNull();
  });

  test('should show a message with the same markup and classes as the site toast', async () => {
    const { single, heading } = siteToast();

    await show({ text: 'Game added to collection', type: 'success' });
    await advance(50);

    expect([...required(toast()).classList].sort()).toEqual([...single.classList].sort());
    expect(find('h2', toast()).className).toBe(heading.className);
    expect(find('h2', toast()).textContent).toBe(heading.textContent);
  });

  test.each(['info', 'success', 'warning', 'danger'] as const)('should use the site style-%s class', async (type) => {
    await show({ text: 'Message', type });

    expect(required(toast())).toHaveExactClasses(['jq-toast-single', `style-${type}`, 'fade']);
  });

  test('should fade in from the faded-out state', async () => {
    await show({ text: 'Message', type: 'success' });

    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade']);

    await advance(50);

    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade', 'fade-in']);
  });

  test('should fade out after the default timeout and then remove the message', async () => {
    await show({ text: 'Message', type: 'success' });
    await advance(DEFAULT_TIMEOUT_MS);

    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade']);

    await advance(FADE_MS);

    expect(toast()).toBeNull();
  });

  // A link in it (the giveaway's game) can then be reached and read: it waits its full time again once let go
  test('should stay while hovered or holding the focus, then leave after its timeout', async () => {
    await show({ text: <a href="/game/x">Game</a>, type: 'success' });
    const wrap = required(root.element);

    await act(() => {
      wrap.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body }));
      wrap.dispatchEvent(new MouseEvent('mouseenter'));
    });
    await advance(DEFAULT_TIMEOUT_MS + FADE_MS);
    expect(toast()).not.toBeNull();

    await act(() => {
      wrap.dispatchEvent(new MouseEvent('mouseleave'));
      find('a', wrap).focus();
    });
    await advance(DEFAULT_TIMEOUT_MS + FADE_MS);
    expect(toast()).not.toBeNull();

    await act(() => find('a', wrap).blur());
    await advance(DEFAULT_TIMEOUT_MS - 1);
    expect(toast()).not.toBeNull();
    await advance(1 + FADE_MS);
    expect(toast()).toBeNull();
  });

  // happy-dom fires no focusout for a focused element that's removed, as Firefox doesn't
  test('should let the next message leave when the last was dismissed by its focused button', async () => {
    await show({ text: 'Kept', type: 'warning', untilDismissed: true });
    const button = find<HTMLButtonElement>('button', required(root.element));
    await act(() => button.focus());
    await act(() => button.click());
    await advance(FADE_MS);
    expect(toast()).toBeNull();

    await show({ text: 'Next', type: 'success' });
    await advance(DEFAULT_TIMEOUT_MS);
    await advance(FADE_MS);

    expect(toast()).toBeNull();
  });

  test('should let a message leave that took the place of one whose link had the focus', async () => {
    await show({ text: <a href="/game/x">Game</a>, type: 'warning', untilDismissed: true });
    await act(() => find('a', required(root.element)).focus());

    await show({ text: 'Next', type: 'success' });
    expect(required(toast()).textContent).toBe('Next');
    await advance(DEFAULT_TIMEOUT_MS);
    await advance(FADE_MS);

    expect(toast()).toBeNull();
  });

  test('should come back when held while fading out', async () => {
    await show({ text: 'Message', type: 'success' });
    await advance(DEFAULT_TIMEOUT_MS);
    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade']);

    await act(() => {
      required(root.element).dispatchEvent(new MouseEvent('mouseenter'));
    });
    await advance(FADE_MS);

    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade', 'fade-in']);
  });

  test('should not come back when held while fading out after being hidden', async () => {
    const message = showToast({ text: 'Message', type: 'success' });
    await act(() => undefined);
    await advance(50);

    await act(() => hideToast(message));
    await act(() => {
      required(root.element).dispatchEvent(new MouseEvent('mouseenter'));
    });
    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade']);

    await advance(FADE_MS);
    expect(toast()).toBeNull();
  });

  test('should use a custom timeout', async () => {
    await show({ text: 'Message', type: 'success', timeoutMs: 5000 });
    await advance(DEFAULT_TIMEOUT_MS + FADE_MS);

    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade', 'fade-in']);

    await advance(5000 - DEFAULT_TIMEOUT_MS);

    expect(toast()).toBeNull();
  });

  test('should replace the current message and restart its timeout', async () => {
    await show({ text: 'First', type: 'success' });
    await advance(DEFAULT_TIMEOUT_MS - 100);
    await show({ text: 'Second', type: 'danger' });
    await advance(200);

    expect(required(root.element).querySelectorAll('.jq-toast-single')).toHaveLength(1);
    expect(required(toast()).textContent).toBe('Second');
    expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-danger', 'fade', 'fade-in']);

    await advance(DEFAULT_TIMEOUT_MS + FADE_MS);

    expect(toast()).toBeNull();
  });

  test('should render rich content such as links', async () => {
    await show({
      text: (
        <>
          Entered giveaway for <a href="/game/Halo-Infinite/achievements">Halo Infinite</a>.
        </>
      ),
      type: 'success'
    });

    const link = find('h2 a', toast());
    expect(link.getAttribute('href')).toBe('/game/Halo-Infinite/achievements');
    expect(find('h2', toast()).textContent).toBe('Entered giveaway for Halo Infinite.');
  });

  test('should show the same message twice', async () => {
    await show({ text: 'Autosave successful.', type: 'success' });
    await advance(DEFAULT_TIMEOUT_MS + FADE_MS);
    expect(toast()).toBeNull();

    await show({ text: 'Autosave successful.', type: 'success' });

    expect(required(toast()).textContent).toBe('Autosave successful.');
  });

  test('should show a message set before it was mounted', async () => {
    await act(() => root.unmount());
    showToast({ text: 'Early', type: 'info' });

    await mountToast();

    expect(required(toast()).textContent).toBe('Early');
  });

  test('should stop showing messages once unmounted', async () => {
    // Shown while mounted, so the check below isn't passing for a component that never shows anything
    await show({ text: 'First', type: 'success' });
    expect(required(toast()).textContent).toBe('First');

    await act(() => root.unmount());
    await show({ text: 'Second', type: 'success' });

    expect(document.querySelector('.jq-toast-single')).toBeNull();
    expect(document.body.textContent).not.toContain('Second');
  });

  describe('until dismissed', () => {
    const dismiss = (): HTMLButtonElement | null => required(toast()).querySelector('button');

    test('should stay past any timeout, with no dismiss button for other messages', async () => {
      await show({ text: 'Message', type: 'success' });
      expect(dismiss()).toBeNull();

      await show({ text: 'Blocked', type: 'warning', untilDismissed: true });
      await advance(DEFAULT_TIMEOUT_MS * 100);

      expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-warning', 'fade', 'fade-in']);
    });

    test('should fade out once its button is pressed', async () => {
      await show({ text: 'Blocked', type: 'warning', untilDismissed: true });
      await advance(50);
      const button = required(dismiss());
      expect(button.getAttribute('aria-label')).toBe('Dismiss');
      expect(button.type).toBe('button');

      await act(() => {
        button.click();
      });
      await advance(FADE_MS);

      expect(toast()).toBeNull();
    });
  });

  describe('progress', () => {
    const bar = (): HTMLElement | null => required(toast()).querySelector('.jq-toast-loader');

    test("should draw the site's loader bar as far along as the run is, hidden from screen readers", async () => {
      await show({ text: 'Removing (1 of 4)', type: 'info', progress: 0.25 });

      expect(required(bar()).style.width).toBe('25%');
      expect(required(bar()).getAttribute('aria-hidden')).toBe('true');
    });

    test('should keep the bar within 0% and 100%', async () => {
      await show({ text: 'Over', type: 'info', progress: 1.5 });
      expect(required(bar()).style.width).toBe('100%');

      await show({ text: 'Under', type: 'info', progress: -1 });
      expect(required(bar()).style.width).toBe('0%');
    });

    test('should draw no bar for a message without progress', async () => {
      await show({ text: 'Message', type: 'info' });

      expect(bar()).toBeNull();
    });

    test('should stay past any timeout', async () => {
      await show({ text: 'Removing', type: 'info', progress: 0 });
      await advance(DEFAULT_TIMEOUT_MS * 10);

      expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-info', 'fade', 'fade-in']);
    });

    test('should update in place without fading again, and then leave after the next message without progress', async () => {
      await show({ text: 'Removing (1 of 2)', type: 'info', progress: 0 });
      await advance(50);
      const shown = toast();

      await show({ text: 'Removing (2 of 2)', type: 'info', progress: 0.5 });
      expect(toast()).toBe(shown);
      expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-info', 'fade', 'fade-in']);
      expect(required(bar()).style.width).toBe('50%');

      await show({ text: 'Removed 2 of 2 games.', type: 'success' });
      expect(toast()).toBe(shown);
      expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-success', 'fade', 'fade-in']);
      expect(bar()).toBeNull();

      await advance(DEFAULT_TIMEOUT_MS + FADE_MS);
      expect(toast()).toBeNull();
    });

    test('should fade out and go when hidden', async () => {
      const message = showToast({ text: 'Removing', type: 'info', progress: 0 });
      await act(() => undefined);
      await advance(50);

      await act(() => hideToast(message));
      expect(required(toast())).toHaveExactClasses(['jq-toast-single', 'style-info', 'fade']);

      await advance(FADE_MS);
      expect(toast()).toBeNull();
    });

    test('should leave a newer message showing when an older one is hidden', async () => {
      const older = showToast({ text: 'Removing', type: 'info', progress: 0 });
      await show({ text: 'Reload the page', type: 'info' });

      await act(() => hideToast(older));
      await advance(FADE_MS);

      expect(required(toast()).textContent).toBe('Reload the page');
    });
  });
});
