// The bits of hls.js, the site's player for its trailers, that restarting one uses
interface TrailerPlayer {
  loadSource: (address: string) => void;
  attachMedia: (trailer: HTMLVideoElement) => void;
}

// A page function (page/page-script.ts): plays the trailer from `address` in a new one of the site's own players, in
// place of the one that found nothing. The page has the player once the trailer has been pressed. In a browser that
// won't let it start by itself, or with another picture showing by now, it's ready for the next press
export const restartTrailer = (address: string): void => {
  const { Hls } = window as Window & { Hls?: new () => TrailerPlayer };
  const trailer = document.querySelector<HTMLVideoElement>('#trailer');
  if (!Hls || !trailer) {
    return;
  }

  const player = new Hls();
  player.loadSource(address);
  player.attachMedia(trailer);
  if (trailer.checkVisibility()) {
    trailer.play().catch(() => undefined);
  }
};
