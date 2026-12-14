import { httpIntercept } from '@ta-x-fetch';
import { addPageScript, waitForElement } from '@ta-x-page';
import { settings, whileSetting } from '@ta-x-storage';

import { restartTrailer } from './restart-trailer';

const { trailerFallback: setting } = settings.game.price;

// Where the site still looks for many games' trailers, and where Microsoft has moved the files
const oldAddress = 'https://cdn-dynmedia-1.microsoft.com/';
const newAddress = 'https://cdn.trailers.xboxservices.com/trailers/00000000-0000-0000-0000-000000000000/';

// How long the new address has to answer: the trailer waits for it
const answerWithinMs = 10_000;

// A video's readyState while it has nothing to play (HAVE_NOTHING)
const nothingLoaded = 0;

const isThere = async (address: string): Promise<boolean> => {
  try {
    return (await fetch(address, { signal: AbortSignal.timeout(answerWithinMs) })).ok;
  } catch {
    // Out of reach, or too slow to answer
    return false;
  }
};

// Plays the trailers on a game's price page that Microsoft has moved, while the setting is on (applied live). At the
// old address there's nothing left, so without this the site's player opens and stays at 0:00. Asks for nothing until
// the trailer is pressed, and leaves the ones the site has the new address for alone. Returns the stop
export default (): (() => void) => {
  const stopped = new AbortController();
  // Read with the setting off too, as the site's player puts a stream of its own in the address's place once pressed
  const moved = waitForElement<HTMLVideoElement>('#trailer', { signal: stopped.signal }).then((trailer) =>
    trailer?.src.startsWith(oldAddress) ? { trailer, address: trailer.src } : null
  );
  // Whether the trailer has been sent to the new address. It's left alone from then on, the setting turned off and on
  // again too, as one still loading from there looks the same as a stuck one
  let sent = false;

  const stop = whileSetting(
    [setting],
    () => setting.value,
    async (aborted) => {
      const found = await moved;
      if (!found || aborted.aborted) {
        return;
      }
      const { trailer, address } = found;
      // Whether a press is being answered: any more until that's done are the same one
      let sending = false;

      // Plays it from the new address if its file is there, else leaves it, to be tried again at the next press
      const send = async (play: (movedTo: string) => unknown): Promise<void> => {
        const movedTo = address.replace(oldAddress, newAddress);
        if ((await isThere(movedTo)) && !aborted.aborted) {
          sent = true;
          await play(movedTo);
        }
        sending = false;
      };

      // For the first press: the site's own handler answers it, and its player then asks for the old address. It stops
      // listening once it has that request, so the check of the new address isn't one more to look at, and the page has
      // its own XMLHttpRequest back for the video that follows
      const changeRequest = (): void => {
        const stopListening = httpIntercept.onRequest(async ({ req, modify }) => {
          if (req.url === address) {
            stopListening();
            await send((movedTo) => modify(() => new Request(movedTo)));
          }
        });
        aborted.addEventListener('abort', stopListening);
      };

      const press = (): void => {
        // Out of sight, it's the site pausing it for another picture
        if (sending || sent || !trailer.checkVisibility()) {
          return;
        }

        if (trailer.src === address) {
          sending = true;
          changeRequest();
        } else if (trailer.readyState === nothingLoaded) {
          // Pressed before, and its player found nothing at the old address. The site's handler has answered its one
          // press, so the trailer's restarted for it
          sending = true;
          void send((movedTo) => addPageScript('ta-x-restart-trailer', restartTrailer, [movedTo]));
        }
      };
      // Ahead of the site's own handler (capture)
      trailer.addEventListener('click', press, { capture: true, signal: aborted });
      // The player's own button gives the page no click, only the video's play or pause: a stuck trailer's says pause, as
      // if it were playing
      trailer.addEventListener('play', press, { signal: aborted });
      trailer.addEventListener('pause', press, { signal: aborted });
    }
  );

  return () => {
    stopped.abort();
    stop();
  };
};
