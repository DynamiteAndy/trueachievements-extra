import sheet from '@ta-x-scss/index.scss';
import { find, mountInPage, renderElement, required } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { YouTubeVideo } from './YouTubeVideo';

describe('game/shared/guide-sites/YouTubeVideo', () => {
  test("renders the video as the site's lazyYT plugin does: its thumbnail through the site's proxy, with YouTube's play button", () => {
    const video = renderElement(<YouTubeVideo id="mG32M23MnRQ" />);

    // As the site renders a walkthrough's video (Gears of War 4, page 3)
    expect(video.className).toBe('lazyYT lazyYT-container');
    expect(video.getAttribute('data-youtube-id')).toBe('mG32M23MnRQ');
    expect(video.style.paddingBottom).toBe('56.25%');
    const thumbnail = find('.ytp-thumbnail', video);
    expect(thumbnail.className).toBe('ytp-thumbnail lazyYT-image-loaded');
    expect(find('button', thumbnail).className).toBe('ytp-large-play-button ytp-button');
    expect(find('button', thumbnail).getAttribute('aria-label')).toBe('Play video');
    // Not a submit: the site's form wraps the page
    expect(find('button', thumbnail).getAttribute('type')).toBe('button');
    expect(find('img', thumbnail).getAttribute('src')).toBe(
      'https://ip.trueachievements.com/remote/img.youtube.com%2Fvi%2FmG32M23MnRQ%2Fhqdefault.jpg?width=640'
    );
    // YouTube isn't reached until it's played
    expect(video.querySelector('iframe')).toBeNull();
  });

  // As every other copied picture: a page of guide videos shouldn't hold up the site's own banner
  test('loads its thumbnail only near the screen, without raising its priority', () => {
    const image = find('.ytp-thumbnail img', renderElement(<YouTubeVideo id="mG32M23MnRQ" />));

    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('decoding')).toBe('async');
    expect(image.hasAttribute('fetchpriority')).toBe(false);
  });

  // The keyboard's way in: Enter or Space on the focused play button clicks it (the browser's, for a real button)
  test('plays the video when its play button is clicked', async () => {
    const video = mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element;

    await act(() => find<HTMLElement>('.ytp-thumbnail button', video).click());

    expect(find('iframe', video).getAttribute('src')).toBe(
      'https://www.youtube.com/embed/mG32M23MnRQ?rel=0&autoplay=1'
    );
  });

  // A player on YouTube's own address may only start itself where the page lets it: without this, a second press does
  test('lets the player start itself, so one press plays the video', async () => {
    const video = mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element;

    await act(() => find<HTMLElement>('.ytp-thumbnail button', video).click());

    expect(find('iframe', video).getAttribute('allow')).toBe('autoplay');
  });

  // The site's advert checker replaces insertBefore, appendChild and append. A player added through one of those counts as
  // an advert, and the browser takes it away part-way through the video
  test("adds the player with replaceChildren, which the site's advert checker leaves alone", async () => {
    const replaced = vi.spyOn(Element.prototype, 'replaceChildren');
    const video = mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element;

    await act(() => find<HTMLElement>('.ytp-thumbnail button', video).click());

    expect(replaced).toHaveBeenCalledExactlyOnceWith(find('iframe', video));
    expect(replaced.mock.contexts).toEqual([video]);
  });

  // The player replaces the focused button: focus would otherwise drop to the page
  test('moves focus on to the player when started from the focused play button, and leaves it when clicked', async () => {
    const byKeyboard = mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element;
    const button = find<HTMLElement>('.ytp-thumbnail button', byKeyboard);
    button.focus();
    await act(() => button.click());
    expect(document.activeElement).toBe(find('iframe', byKeyboard));

    (document.activeElement as HTMLElement | null)?.blur();
    const byMouse = mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element;
    await act(() => find<HTMLElement>('.ytp-thumbnail', byMouse).click());
    expect(document.activeElement).not.toBe(find('iframe', byMouse));
  });

  test("plays the video in YouTube's player once its thumbnail is clicked", async () => {
    const video = mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element;

    await act(() => find<HTMLElement>('.ytp-thumbnail', video).click());

    expect(required(video).className).toBe('lazyYT lazyYT-container lazyYT-video-loaded');
    expect(required(video).querySelector('.ytp-thumbnail')).toBeNull();
    expect(find('iframe', video).getAttribute('src')).toBe(
      'https://www.youtube.com/embed/mG32M23MnRQ?rel=0&autoplay=1'
    );
  });

  test('starts the video part of the way through where its link did', async () => {
    const video = mountInPage(<YouTubeVideo id="mG32M23MnRQ" start={95} />).root.element;

    await act(() => find<HTMLElement>('.ytp-thumbnail', video).click());

    expect(find('iframe', video).getAttribute('src')).toBe(
      'https://www.youtube.com/embed/mG32M23MnRQ?rel=0&autoplay=1&start=95'
    );
  });

  // YouTube has no picture for a playlist, so the site's proxy isn't asked for one
  test("shows a playlist as a play button alone, and plays it by the playlist's own id", async () => {
    const playlist = mountInPage(<YouTubeVideo id="videoseries" list="PLC77007E23FF423C6" />).root.element;
    expect(required(playlist).querySelector('img')).toBeNull();

    await act(() => find<HTMLElement>('.ytp-thumbnail button', playlist).click());

    expect(find('iframe', playlist).getAttribute('src')).toBe(
      'https://www.youtube.com/embed/videoseries?rel=0&autoplay=1&list=PLC77007E23FF423C6'
    );
  });

  // The attribute for it (frameborder) is deprecated, so the site's copied style alone keeps the browser's own border off
  test('draws the player without a border', () => {
    expect(sheet.replace(/\s+/g, '')).toMatch(/\.lazyYT-containeriframe\{[^}]*border:0[;}]/);
  });

  // The site's copied style takes the ring away; ours puts one back on our copied videos only, from the keyboard only
  test("has a keyboard focus ring on our copied videos' play button, leaving the site's own videos alone", () => {
    // As lightningcss writes it, compared without spaces
    const css = sheet.replace(/\s+/g, '');

    expect(css).toContain('.ta-x-copied-body.ytp-button:focus-visible{outline-offset:-4px;outline:2pxsolid#fff}');
    // Never unscoped, which would ring the site's own videos too
    expect(css).not.toMatch(/(^|[},])\.ytp-button:focus-visible/);
  });
});
