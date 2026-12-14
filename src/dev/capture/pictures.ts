// The site's pictures of games and achievements, and its articles', in a capture, swapped for the placeholder
import { placeholderPicture } from './gamer';

// A copy of the placeholder with no shape of its own, which takes a picture's from its width and height, for an
// article's pictures: screenshots and box art keep their boxes
export const placeholderFill = '/images/placeholder/thumb-ta-fill.svg';

// Where the site keeps them: achievement and game pictures (/imagestore), game banners (/gameimage and its sized folders)
const gamePicture = /^\/(?:imagestore|gameimage[a-z]*)\//;
// An article's or official review's pictures (/imgs, /customimages), its staff author's (/images/staff), and its game's
// box art (/contentimages, or the store's through the site's image proxy). YouTube thumbnails stay
const articlePicture =
  /^(?:https:\/\/www\.trueachievements\.com)?\/(?:imgs|customimages|contentimages|images\/staff)\/|^https:\/\/ip\.trueachievements\.com\/remote\/store-images\./;

const fromSite = (value: string | null, folder: RegExp = gamePicture): boolean =>
  value !== null && value.split(',').some((candidate) => folder.test(candidate.trim()));

// The loaded pictures' own sizes in `page`, by their src as written: an article's markup can give a picture another
// shape (box art marked 16:9), which the browser ignores once it has the picture, but the placeholder follows
export const pictureSizes = (page: Document): Map<string, { width: number; height: number }> =>
  new Map(
    [...page.querySelectorAll('img')]
      .filter((picture) => picture.naturalWidth && picture.naturalHeight && picture.getAttribute('src'))
      .map((picture) => [
        picture.getAttribute('src') ?? '',
        { width: picture.naturalWidth, height: picture.naturalHeight }
      ])
  );

// Every game, achievement and article picture in `document`, a parsed copy of the page, becomes the placeholder, as do a
// <picture>'s other sources for it, so a story fetches none of them. `sizes` (pictureSizes) corrects an article
// picture's height to its own shape. How many it replaced
export const standInPictures = (
  document: Document,
  sizes: Map<string, { width: number; height: number }> = new Map()
): number => {
  let pictures = 0;
  for (const picture of document.querySelectorAll('img')) {
    const game = fromSite(picture.getAttribute('src')) || fromSite(picture.getAttribute('srcset'));
    const article = fromSite(picture.getAttribute('src'), articlePicture);
    if (!game && !article) {
      continue;
    }
    const sized = picture.hasAttribute('width') && picture.hasAttribute('height');
    const own = sizes.get(picture.getAttribute('src') ?? '');
    const width = Number(picture.getAttribute('width'));
    if (article && sized && own && width) {
      picture.setAttribute('height', String(Math.round((width * own.height) / own.width)));
    }
    picture.setAttribute('src', article && sized ? placeholderFill : placeholderPicture);
    picture.removeAttribute('srcset');
    picture.removeAttribute('sizes');
    pictures++;
  }
  for (const source of document.querySelectorAll('picture > source')) {
    const srcset = source.getAttribute('srcset');
    if (fromSite(srcset) || fromSite(srcset, articlePicture)) {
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

// `css`, the capture's site CSS, with each sheet of achievement pictures swapped for the placeholder
export const standInSheets = (css: string): string => css.replaceAll(achievementSheet, `url("${placeholderPicture}")`);
