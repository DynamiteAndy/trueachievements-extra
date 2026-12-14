// The site's pictures of games and achievements in a capture, swapped for its own placeholder
import { placeholderPicture } from './gamer';

// Where the site keeps them: achievement and game pictures (/imagestore), game banners (/gameimage and its sized folders)
const gamePicture = /^\/(?:imagestore|gameimage[a-z]*)\//;

const fromSite = (value: string | null): boolean =>
  value !== null && value.split(',').some((candidate) => gamePicture.test(candidate.trim()));

// Every game and achievement picture in `document`, a parsed copy of the page, becomes the site's placeholder (small at
// 32 px and under), as do a <picture>'s other sources for it, so a story fetches none of them. How many it replaced
export const standInPictures = (document: Document): number => {
  let pictures = 0;
  for (const picture of document.querySelectorAll('img')) {
    if (!fromSite(picture.getAttribute('src')) && !fromSite(picture.getAttribute('srcset'))) {
      continue;
    }
    const size = Number(picture.getAttribute('width') ?? 0);
    picture.setAttribute('src', size > 0 && size <= 32 ? placeholderPicture.small : placeholderPicture.large);
    picture.removeAttribute('srcset');
    picture.removeAttribute('sizes');
    pictures++;
  }
  for (const source of document.querySelectorAll('picture > source')) {
    if (fromSite(source.getAttribute('srcset'))) {
      source.remove();
    }
  }
  // A list's achievement pictures: tiles of a sprite sheet, each placed by its row's --t. The placeholder sheet that
  // standInSheets swaps in has one picture, so every tile shows its top
  for (const tile of document.querySelectorAll<HTMLElement>('[class^="sms"]')) {
    tile.style.setProperty('--t', '0');
    pictures++;
  }
  return pictures;
};

// The sprite sheets of a game's achievement pictures (/smaps/<n>_G<game>_<sheet>_<n>.jpg); its flags' are .png
const achievementSheet = /url\((["']?)[^"')]*\/smaps\/\d+_G\d+_\d+_\d+\.jpg\1\)/g;

// `css`, the capture's site CSS, with each sheet of achievement pictures swapped for the site's placeholder
export const standInSheets = (css: string): string =>
  css.replaceAll(achievementSheet, `url("${placeholderPicture.large}")`);
