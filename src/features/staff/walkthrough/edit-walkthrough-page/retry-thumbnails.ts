// How often, and how far apart, a thumbnail that fails to load is asked for again. The site writes an upload's
// thumbnail a second or two after the upload window reloads the editor, so the first ask can find nothing there yet
export const thumbnailTries = 5;
export const thumbnailRetryMs = 2000;

const failed = (thumbnail: HTMLImageElement): boolean => thumbnail.complete && thumbnail.naturalWidth === 0;

// Asks again for each thumbnail that failed to load, or fails later, up to thumbnailTries times, thumbnailRetryMs
// apart. The same address: the browser fetches a failed image afresh when its src is set again. Gives back a function
// that stops waiting
export const retryThumbnails = (thumbnails: readonly HTMLImageElement[]): (() => void) => {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const stops = thumbnails.map((thumbnail) => {
    const src = thumbnail.getAttribute('src');
    let tries = 0;
    const retry = () => {
      if (src === null || tries >= thumbnailTries) {
        return;
      }
      tries += 1;
      const timer = setTimeout(() => {
        timers.delete(timer);
        thumbnail.removeAttribute('src');
        thumbnail.setAttribute('src', src);
      }, thumbnailRetryMs);
      timers.add(timer);
    };
    thumbnail.addEventListener('error', retry);
    if (failed(thumbnail)) {
      retry();
    }
    return () => thumbnail.removeEventListener('error', retry);
  });

  return () => {
    stops.forEach((stop) => stop());
    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
  };
};
