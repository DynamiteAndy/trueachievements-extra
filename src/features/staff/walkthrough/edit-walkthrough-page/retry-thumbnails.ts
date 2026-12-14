import { siteUrl } from '@ta-x-site';

// The wait before each time a thumbnail that fails to load is asked for again: a few, spaced out, over three minutes, as
// the site can take over a minute after an upload to write it
export const thumbnailRetryWaitsMs = [5000, 10_000, 20_000, 40_000, 60_000, 60_000] as const;

// The site's own stand-in picture, shown while a thumbnail isn't there yet
export const thumbnailPlaceholder = `${siteUrl}/images/placeholder/thumb-ta.png`;

const failed = (thumbnail: HTMLImageElement): boolean => thumbnail.complete && thumbnail.naturalWidth === 0;

export interface ThumbnailRetries {
  // Asks at once for the thumbnails that have failed, and from then on for any that fail
  start: () => void;
  // Stops waiting and puts the addresses back
  stop: () => void;
}

// Shows the placeholder for each thumbnail that failed to load, or fails later. Once started, asks for the thumbnail
// again out of sight, at once if it failed before the start (the site may have written it since), then after each of
// thumbnailRetryWaitsMs, putting it back once it loads. The same address: the browser fetches a failed image afresh
export const retryThumbnails = (thumbnails: readonly HTMLImageElement[]): ThumbnailRetries => {
  let started = false;
  const retries = thumbnails.flatMap((thumbnail) => {
    const src = thumbnail.getAttribute('src');
    if (src === null) {
      return [];
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let ask: HTMLImageElement | undefined;
    let tries = 0;
    let waitingForStart = false;
    const putBack = () => thumbnail.setAttribute('src', src);
    const askAgain = () => {
      // Its image was deleted
      if (!thumbnail.isConnected) {
        return;
      }
      ask = new Image();
      ask.onload = putBack;
      ask.onerror = retry;
      ask.src = src;
    };
    const retry = () => {
      const wait = thumbnailRetryWaitsMs[tries];
      if (wait === undefined) {
        return;
      }
      tries += 1;
      timer = setTimeout(askAgain, wait);
    };
    // Once: the placeholder failing too mustn't start a second round
    const standIn = () => {
      thumbnail.removeEventListener('error', standIn);
      thumbnail.setAttribute('src', thumbnailPlaceholder);
      if (started) {
        retry();
      } else {
        waitingForStart = true;
      }
    };
    thumbnail.addEventListener('error', standIn);
    if (failed(thumbnail)) {
      standIn();
    }

    const start = () => {
      if (waitingForStart) {
        waitingForStart = false;
        askAgain();
      }
    };
    const stop = () => {
      thumbnail.removeEventListener('error', standIn);
      clearTimeout(timer);
      if (ask) {
        ask.onload = null;
        ask.onerror = null;
      }
      if (thumbnail.getAttribute('src') !== src) {
        putBack();
      }
    };

    return [{ start, stop }];
  });

  return {
    start: () => {
      started = true;
      retries.forEach(({ start }) => start());
    },
    stop: () => retries.forEach(({ stop }) => stop())
  };
};
