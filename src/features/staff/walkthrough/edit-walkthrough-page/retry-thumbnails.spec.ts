import { readFixtureDocument, useFakeTimers } from '@ta-x-test';

import { retryThumbnails, thumbnailRetryMs, thumbnailTries } from './retry-thumbnails';

describe('staff/walkthrough/edit-walkthrough-page/retry-thumbnails', () => {
  // The site's thumbnails, from its image selector as captured
  const thumbnails = () => [
    ...readFixtureDocument(
      '@ta-x-test-views/staff-edit-walkthrough-page/image-viewer-apostrophe.html'
    ).querySelectorAll<HTMLImageElement>('.ivimage a img')
  ];

  // A thumbnail as the browser left it: loaded (with a width) or failed (none)
  const loaded = (thumbnail: HTMLImageElement, width: number): HTMLImageElement => {
    Object.defineProperty(thumbnail, 'complete', { value: true });
    Object.defineProperty(thumbnail, 'naturalWidth', { value: width });
    return thumbnail;
  };

  // Each time the thumbnail is asked for again: its src set again, to the same address
  const asks = (thumbnail: HTMLImageElement) => {
    const src = thumbnail.getAttribute('src');
    const setAttribute = vi.spyOn(thumbnail, 'setAttribute');
    return () => setAttribute.mock.calls.filter(([name, value]) => name === 'src' && value === src).length;
  };

  beforeEach(() => {
    useFakeTimers();
  });

  test('should ask again, after a wait, for a thumbnail that had already failed', () => {
    const [thumbnail] = thumbnails().map((image) => loaded(image, 0));
    const count = asks(thumbnail);

    const stop = retryThumbnails([thumbnail]);
    vi.advanceTimersByTime(thumbnailRetryMs - 1);
    expect(count()).toBe(0);

    vi.advanceTimersByTime(1);
    expect(count()).toBe(1);
    expect(thumbnail.getAttribute('src')).toMatch(/\/customimages\/thumbs\/\d+\.jpg$/);
    stop();
  });

  test('should leave a thumbnail that loaded, and ask again for one only once it fails', () => {
    const [shown, failsLater] = thumbnails().map((image) => loaded(image, 142));
    const shownAsks = asks(shown);
    const failsLaterAsks = asks(failsLater);

    const stop = retryThumbnails([shown, failsLater]);
    vi.advanceTimersByTime(thumbnailRetryMs * 3);
    expect([shownAsks(), failsLaterAsks()]).toEqual([0, 0]);

    failsLater.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(thumbnailRetryMs);
    expect([shownAsks(), failsLaterAsks()]).toEqual([0, 1]);
    stop();
  });

  test(`should give up after ${thumbnailTries} tries`, () => {
    const [thumbnail] = thumbnails().map((image) => loaded(image, 0));
    const count = asks(thumbnail);

    const stop = retryThumbnails([thumbnail]);
    for (let n = 0; n < thumbnailTries + 3; n++) {
      vi.advanceTimersByTime(thumbnailRetryMs);
      thumbnail.dispatchEvent(new Event('error'));
    }
    vi.advanceTimersByTime(thumbnailRetryMs);

    expect(count()).toBe(thumbnailTries);
    stop();
  });

  test('should ask no more once stopped, whether waiting or failing again', () => {
    const [waiting, failsAfter] = thumbnails().map((image) => loaded(image, 0));
    const waitingAsks = asks(waiting);
    const failsAfterAsks = asks(failsAfter);

    retryThumbnails([waiting, failsAfter])();
    failsAfter.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(thumbnailRetryMs * 3);

    expect([waitingAsks(), failsAfterAsks()]).toEqual([0, 0]);
  });
});
