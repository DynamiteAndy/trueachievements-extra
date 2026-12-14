import { readFixtureDocument, stubPageGlobal, useFakeTimers } from '@ta-x-test';

import { retryThumbnails, thumbnailPlaceholder, thumbnailRetryWaitsMs } from './retry-thumbnails';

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

  // As once the selector is opened; gives back the stop
  const startRetries = (images: HTMLImageElement[]): (() => void) => {
    const { start, stop } = retryThumbnails(images);
    start();
    return stop;
  };

  const [firstWait, secondWait] = thumbnailRetryWaitsMs;
  const allWaits = thumbnailRetryWaitsMs.reduce((total, wait) => total + wait, 0);
  // The browser's own fetches, out of sight: each new Image, which the test loads or fails
  let asked: HTMLImageElement[];

  beforeEach(() => {
    useFakeTimers();
    asked = [];
    stubPageGlobal(
      'Image',
      class {
        constructor() {
          const image = document.createElement('img');
          asked.push(image);
          return image;
        }
      }
    );
  });

  test('should show the placeholder for a thumbnail that had failed, until asking again finds it', () => {
    const [thumbnail] = thumbnails().map((image) => loaded(image, 0));
    const src = thumbnail.getAttribute('src');

    const stop = startRetries([thumbnail]);
    expect(thumbnail.getAttribute('src')).toBe(thumbnailPlaceholder);
    expect(asked.map((image) => image.getAttribute('src'))).toEqual([src]);

    [firstWait, secondWait].forEach((wait, index) => {
      asked[index].dispatchEvent(new Event('error'));
      expect(thumbnail.getAttribute('src')).toBe(thumbnailPlaceholder);
      vi.advanceTimersByTime(wait - 1);
      expect(asked).toHaveLength(index + 1);
      vi.advanceTimersByTime(1);
      expect(asked).toHaveLength(index + 2);
    });
    asked[2].dispatchEvent(new Event('load'));
    expect(thumbnail.getAttribute('src')).toBe(src);

    vi.advanceTimersByTime(allWaits);
    expect(asked).toHaveLength(3);
    stop();
  });

  test('should leave a thumbnail that loaded, and stand in for one only once it fails', () => {
    const [shown, failsLater] = thumbnails().map((image) => loaded(image, 142));
    const src = shown.getAttribute('src');

    const stop = startRetries([shown, failsLater]);
    vi.advanceTimersByTime(allWaits);
    expect(asked).toHaveLength(0);

    failsLater.dispatchEvent(new Event('error'));
    expect(asked).toHaveLength(0);
    vi.advanceTimersByTime(firstWait);
    expect(asked).toHaveLength(1);
    expect(shown.getAttribute('src')).toBe(src);
    expect(failsLater.getAttribute('src')).toBe(thumbnailPlaceholder);
    stop();
  });

  test('should show the placeholder but ask for nothing until started, then ask at once', () => {
    const [failedBefore, failsLater] = thumbnails().map((image, index) => loaded(image, index === 0 ? 0 : 142));

    const { start, stop } = retryThumbnails([failedBefore, failsLater]);
    failsLater.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(allWaits);
    expect([failedBefore, failsLater].map((image) => image.getAttribute('src'))).toEqual([
      thumbnailPlaceholder,
      thumbnailPlaceholder
    ]);
    expect(asked).toHaveLength(0);

    start();
    expect(asked).toHaveLength(2);
    stop();
  });

  test('should stop asking for a thumbnail whose image is deleted', () => {
    const [thumbnail] = thumbnails().map((image) => loaded(image, 0));

    const stop = startRetries([thumbnail]);
    asked[0].dispatchEvent(new Event('error'));
    thumbnail.closest('.ivimage')?.remove();
    vi.advanceTimersByTime(allWaits);

    expect(asked).toHaveLength(1);
    stop();
  });

  test('should start one round only when the placeholder fails too', () => {
    const [thumbnail] = thumbnails().map((image) => loaded(image, 0));

    const stop = startRetries([thumbnail]);
    thumbnail.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(firstWait);

    expect(asked).toHaveLength(1);
    stop();
  });

  test(`should give up after ${thumbnailRetryWaitsMs.length} waits, keeping the placeholder`, () => {
    const [thumbnail] = thumbnails().map((image) => loaded(image, 0));

    const stop = startRetries([thumbnail]);
    [...thumbnailRetryWaitsMs, allWaits].forEach((wait) => {
      asked.at(-1)?.onerror?.(new Event('error'));
      vi.advanceTimersByTime(wait);
    });

    expect(asked).toHaveLength(thumbnailRetryWaitsMs.length + 1);
    expect(thumbnail.getAttribute('src')).toBe(thumbnailPlaceholder);
    stop();
  });

  test('should ask no more once stopped, and put the address back', () => {
    const [waiting, asking] = thumbnails().map((image) => loaded(image, 0));
    const later = loaded(thumbnails()[0], 100);
    const addresses = [waiting, asking, later].map((image) => image.getAttribute('src'));

    const stopAsking = startRetries([asking]);
    const stopWaiting = startRetries([waiting, later]);
    asked[1].dispatchEvent(new Event('error'));
    stopAsking();
    stopWaiting();
    asked[0].dispatchEvent(new Event('error'));
    later.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(allWaits);

    expect(asked).toHaveLength(2);
    expect([waiting, asking, later].map((image) => image.getAttribute('src'))).toEqual(addresses);
  });
});
