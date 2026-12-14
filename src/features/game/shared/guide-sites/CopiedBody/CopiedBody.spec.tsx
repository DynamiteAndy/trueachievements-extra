import { find, mountInPage, readFixtureDocument, stubResizeObserver } from '@ta-x-test';
import { act } from 'preact/test-utils';

import styles from '../styles';

import { CopiedBody } from './CopiedBody';

describe('game/shared/guide-sites/CopiedBody', () => {
  // Gears of War's review on XboxAchievements: a picture box between two paragraphs
  const page = 'https://www.xboxachievements.com/game/gears-of-war/review/';
  const html = find(
    '.list__descr',
    readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gears-of-war.html').body
  ).innerHTML;

  // The body's text laid out to textBottom; returns its floated picture, not yet moved
  let textBottom = 0;
  const mountBody = (): { container: HTMLElement; picture: HTMLElement } => {
    // Nothing is laid out yet: the picture and the paragraph beside it both at the top
    textBottom = 0;
    vi.spyOn(Range.prototype, 'getBoundingClientRect').mockImplementation(() =>
      DOMRect.fromRect({ y: 0, height: textBottom })
    );
    // The picture's box starts below its top margin, as a browser measures it
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.matches('.image-style-align-right')
        ? DOMRect.fromRect({ y: Number.parseFloat((this as HTMLElement).style.marginTop) || 0, height: 200 })
        : DOMRect.fromRect({});
    });

    const { container } = mountInPage(<CopiedBody html={html} baseUrl={page} />);
    const picture = find<HTMLElement>('.image-style-align-right', find('.body', container));
    expect(picture.style.marginTop).toBe('');
    return { container, picture };
  };

  test('should centre its floated pictures again as the column narrows, read from the line above it', () => {
    const resizes = stubResizeObserver();
    const { container, picture } = mountBody();

    // Laid out: the paragraph runs 200 past the picture
    textBottom = 400;
    resizes.resize(find(`.${styles.copiedBodyWidth}`, container));

    expect(picture.style.marginTop).toBe('100px');
  });

  // Centring changes the body's height: watching the body itself would be a change in its own resize callback, Chrome's
  // "ResizeObserver loop" error on the site's window
  test("should leave the body's own size unwatched", () => {
    const resizes = stubResizeObserver();
    const { container } = mountBody();

    expect([resizes.follows(find('.body', container)), resizes.followedSizes()]).toEqual([false, 1]);
  });

  test('should centre its floated pictures again as a picture loads', () => {
    stubResizeObserver();
    const { container, picture } = mountBody();

    textBottom = 400;
    find('img', container).dispatchEvent(new Event('load'));

    expect(picture.style.marginTop).toBe('100px');
  });

  test('should play each video and playlist from where the copy starts it', async () => {
    const { container } = mountInPage(
      <CopiedBody
        html='<p>Watch them all:</p><div class="lazyYT" data-youtube-id="0okQ-Sfiugk" data-youtube-start="95"></div><div class="lazyYT" data-youtube-id="mG32M23MnRQ"></div><div class="lazyYT" data-youtube-id="videoseries" data-youtube-list="PLC77007E23FF423C6" data-youtube-start="95"></div>'
        baseUrl={page}
      />
    );

    await act(() =>
      container.querySelectorAll<HTMLElement>('.ytp-thumbnail').forEach((thumbnail) => thumbnail.click())
    );

    expect([...container.querySelectorAll('iframe')].map((player) => player.getAttribute('src'))).toEqual([
      'https://www.youtube.com/embed/0okQ-Sfiugk?rel=0&autoplay=1&start=95',
      'https://www.youtube.com/embed/mG32M23MnRQ?rel=0&autoplay=1',
      'https://www.youtube.com/embed/videoseries?rel=0&autoplay=1&list=PLC77007E23FF423C6&start=95'
    ]);
  });
});
