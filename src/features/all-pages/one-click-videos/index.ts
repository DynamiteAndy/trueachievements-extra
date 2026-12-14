import { settings, whileSetting } from '@ta-x-storage';

const { oneClickVideos: setting } = settings.allPages;

// The site's own videos (its lazyYT plugin) load YouTube's player on the first press, which then waits for a second.
// Lets that player start itself, and puts it back in past the adverts' checker: one added as the site adds it can be
// taken away as an advert part-way through the video (YouTubeVideo, which plays the videos in what we copy, has more).
// Those already have their `allow`, so they're left as they are. Pressed from the keyboard, focus moves on to the player,
// as it does for those, rather than dropping to the page: the site has taken the focused play button away
const playPressedVideo = (event: MouseEvent): void => {
  // The path the press took: the site has taken the pressed thumbnail out of its box by now
  const box = event
    .composedPath()
    .find((target): target is Element => target instanceof Element && target.matches('.lazyYT'));
  const player = box?.querySelector<HTMLIFrameElement>('iframe:not([allow])');
  if (!box || !player) {
    return;
  }

  player.allow = 'autoplay';
  box.replaceChildren(player);

  // A key's press is a click with no count, where a mouse's counts from 1
  if (event.detail === 0) {
    player.focus({ preventScroll: true });
  }
};

// Plays the site's own videos with one press while the setting is on: applied live, so turning it off in the menu
// leaves the next video to the site at once. It listens on the document, so the site's own handler, on the thumbnail,
// has loaded the player by the time the press gets there, whether by mouse or keyboard. Returns the stop
export default (): (() => void) =>
  whileSetting(
    [setting],
    () => setting.value,
    (aborted) => document.addEventListener('click', playPressedVideo, { signal: aborted })
  );
