import { settings } from '@ta-x-storage';
import {
  changeSettingLive,
  click,
  expectAppliesLive,
  find,
  mountInPage,
  required,
  setHtml,
  setSettings
} from '@ta-x-test';

import { YouTubeVideo } from '../../game/shared/guide-sites/YouTubeVideo';

import oneClickVideos from '.';

describe('one-click-videos', () => {
  const { oneClickVideos: setting } = settings.allPages;

  const run = (): void => {
    onTestFinished(oneClickVideos());
  };

  // What the site's plugin does once a video's thumbnail is pressed: the player takes the thumbnail's place, and the
  // press is cancelled
  const runPlugin = (box: HTMLElement): HTMLElement => {
    const thumbnail = find('.ytp-thumbnail', box);
    thumbnail.addEventListener('click', (event) => {
      // A browser keeps the path a press started with, where happy-dom works it out again from where things are now
      const path = event.composedPath();
      event.composedPath = () => path;

      event.preventDefault();
      thumbnail.remove();
      const player = document.createElement('iframe');
      player.setAttribute('src', `https://www.youtube.com/embed/${box.dataset.youtubeId}?rel=0&autoplay=1`);
      player.setAttribute('frameborder', '0');
      player.setAttribute('allowfullscreen', '');
      box.insertBefore(player, null);
      box.classList.add('lazyYT-video-loaded');
    });

    return box;
  };

  // A solution's video
  const siteVideo = (): HTMLElement => {
    setHtml('@ta-x-test-views/achievement-page/did-everybody-see-that.html');

    return runPlugin(find('.lazyYT'));
  };

  // The keyboard presses the play button, the mouse whichever part of the thumbnail it's over
  test.each(['button', 'img'])("lets the site's player start itself once its thumbnail's %s is pressed", (part) => {
    setSettings({ 'allPages.oneClickVideos': true });
    run();
    const box = siteVideo();

    const press = click(find(part, box));

    expect(box.innerHTML).toBe(
      '<iframe src="https://www.youtube.com/embed/cgcywKgrnJ4?rel=0&amp;autoplay=1" frameborder="0" allowfullscreen="" allow="autoplay"></iframe>'
    );
    expect(box.className).toBe('lazyYT commentvideo lazyYT-container lazyYT-video-loaded');
    expect(press.defaultPrevented).toBe(true);
  });

  // The site's advert checker replaces insertBefore, appendChild and append: the browser takes away a player added
  // through one of those. It reads `allow` as the player goes in, so one given it later still waits for a second press
  test("puts the player back in with replaceChildren, which the site's advert checker leaves alone, once it may start itself", () => {
    setSettings({ 'allPages.oneClickVideos': true });
    run();
    const box = siteVideo();
    const replaceChildren = box.replaceChildren.bind(box);
    const allowed: (string | null)[] = [];
    const replaced = vi.spyOn(Element.prototype, 'replaceChildren').mockImplementation((player) => {
      allowed.push((player as Element).getAttribute('allow'));
      replaceChildren(player);
    });

    click(find('button', box));

    expect(replaced).toHaveBeenCalledExactlyOnceWith(find('iframe', box));
    expect(replaced.mock.contexts).toEqual([box]);
    expect(allowed).toEqual(['autoplay']);
  });

  // Put back in, a player starts again from the beginning
  test('leaves a video loaded while the setting was off as it is when the page is pressed elsewhere', async () => {
    run();
    const box = siteVideo();
    click(find('button', box));
    const player = find('iframe', box);
    await changeSettingLive(setting, true);
    const replaced = vi.spyOn(Element.prototype, 'replaceChildren');

    click(find('h2'));

    expect(replaced).not.toHaveBeenCalled();
    expect([...box.children]).toEqual([player]);
    expect(player.hasAttribute('allow')).toBe(false);
  });

  test("starts the pressed video, not one above it that's waiting for its second press", async () => {
    run();
    const box = siteVideo();
    const above = runPlugin(box.cloneNode(true) as HTMLElement);
    box.before(above);
    click(find('button', above));
    await changeSettingLive(setting, true);

    click(find('button', box));

    expect(find('iframe', box).getAttribute('allow')).toBe('autoplay');
    expect(find('iframe', above).hasAttribute('allow')).toBe(false);
  });

  // The site takes the pressed play button away, and the focus with it. The browser gives a key's press a `detail` of 0,
  // as `click` does, and a mouse's the number of clicks
  test('moves the focus to a player started from the keyboard, without scrolling to it', () => {
    setSettings({ 'allPages.oneClickVideos': true });
    run();
    const box = siteVideo();
    const button = find<HTMLElement>('button', box);
    button.focus();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    click(button);

    expect(document.activeElement).toBe(find('iframe', box));
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  test('leaves the focus alone when a video is started with the mouse', () => {
    setSettings({ 'allPages.oneClickVideos': true });
    run();
    const box = siteVideo();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    find('img', box).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));

    expect(find('iframe', box).getAttribute('allow')).toBe('autoplay');
    expect(focus).not.toHaveBeenCalled();
  });

  test('leaves the videos in what we copy alone, whose players may start themselves already', () => {
    setSettings({ 'allPages.oneClickVideos': true });
    run();
    const video = required(mountInPage(<YouTubeVideo id="mG32M23MnRQ" />).root.element);
    click(find('.ytp-thumbnail button', video));
    const player = find('iframe', video);
    const replaced = vi.spyOn(Element.prototype, 'replaceChildren');

    click(video);

    expect(replaced).not.toHaveBeenCalled();
    expect([...video.children]).toEqual([player]);
  });

  test('applies live, leaving the next video to the site once turned off', async () => {
    run();

    await expectAppliesLive(setting, () => {
      const box = siteVideo();
      click(find('button', box));

      return box.outerHTML;
    });
  });
});
