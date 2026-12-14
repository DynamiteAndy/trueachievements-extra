import {
  controllerButtonSize,
  controllerButtonSrc,
  smileys,
  smileySrc,
  type ControllerButton,
  type Smiley,
  onHost
} from '@ta-x-site';

// A guide site's button or smiley as one of TrueAchievements' own (@ta-x-site's images), at its size
type SiteImage = { src: string; alt: string; size: number[] };

const controllerButton = (code: ControllerButton): SiteImage => ({
  src: controllerButtonSrc(code),
  alt: code,
  size: [controllerButtonSize, controllerButtonSize]
});
const smiley = (name: Smiley): SiteImage => {
  const { width, height } = smileys.find((site) => site.name === name) ?? { width: 15, height: 15 };

  return { src: smileySrc(name), alt: name, size: [width, height] };
};

// The face buttons, bumpers, triggers and sticks, by the same file names on Gamertag Nation and XboxAchievements
const xboxButtonImages: Record<string, SiteImage> = {
  'a.png': controllerButton('cn_A'),
  'b.png': controllerButton('cn_B'),
  'x.png': controllerButton('cn_X'),
  'y.png': controllerButton('cn_Y'),
  'lb.png': controllerButton('cn_LB'),
  'rb.png': controllerButton('cn_RB'),
  'lt.png': controllerButton('cn_LT'),
  'rt.png': controllerButton('cn_RT'),
  'ls.png': controllerButton('cn_LS'),
  'rs.png': controllerButton('cn_RS')
};

// The d-pad, by the same file names on Gamertag Nation and PlaystationTrophies
const dpadImages: Record<string, SiteImage> = {
  'dpad.png': controllerButton('cn_dpad'),
  'dpadup.png': controllerButton('cn_up'),
  'dpadright.png': controllerButton('cn_right'),
  'dpaddown.png': controllerButton('cn_down'),
  'dpadleft.png': controllerButton('cn_left')
};

interface GuideSiteImages {
  host: string;
  folder: string;
  loadsElsewhere: boolean;
  images: Record<string, SiteImage>;
}

// Each guide site's folder of buttons and smilies, by lower-case file name. `loadsElsewhere`: whether its pictures
// load on TrueAchievements; those that don't, and that TrueAchievements has no equivalent for (e.g. Gamertag Nation's
// Party, PlaystationTrophies' trophies and touchpad), become their name as text.
const guideSiteImages: GuideSiteImages[] = [
  {
    // From its misc.php?do=showsmilies. They don't load on other sites
    host: 'gamertagnation.com',
    folder: '/images/smilies/',
    loadsElsewhere: false,
    images: {
      ...xboxButtonImages,
      ...dpadImages,
      // The Menu and View buttons, and the Xbox 360's Start and Back
      'start.png': controllerButton('cn_start'),
      'start-360.png': controllerButton('cn_start'),
      'view.png': controllerButton('cn_back'),
      'back.png': controllerButton('cn_back'),
      'smile.gif': smiley('smile'),
      'smirk.gif': smiley('wink'),
      'grin.gif': smiley('laugh'),
      'lol.gif': smiley('laugh'),
      'blush.gif': smiley('redface'),
      'really2.gif': smiley('roll'),
      'mad.gif': smiley('angry'),
      'snooze.gif': smiley('sleep'),
      'cry.gif': smiley('cry')
    }
  },
  {
    // Its guides' buttons (found on its guide pages). They load elsewhere, so its others (e.g. its gamerscore icon,
    // g-icon.gif) are kept
    host: 'xboxachievements.com',
    folder: '/images/misc/',
    loadsElsewhere: true,
    images: {
      ...xboxButtonImages,
      'back.png': controllerButton('cn_back'),
      'start.png': controllerButton('cn_start')
    }
  },
  {
    // Its guides' buttons and trophies (found on its guide pages). They don't load on other sites. Its PlayStation
    // buttons become the Xbox buttons in their place (Cross is A, L1 is LB, Select is View)
    host: 'playstationtrophies.org',
    folder: '/forum/images/smilies/',
    loadsElsewhere: false,
    images: {
      'cross18x18.png': controllerButton('cn_A'),
      'circle18x18.png': controllerButton('cn_B'),
      'square18x18.png': controllerButton('cn_X'),
      'triangle18x18.png': controllerButton('cn_Y'),
      'l_1.png': controllerButton('cn_LB'),
      'l1.png': controllerButton('cn_LB'),
      'r_1.png': controllerButton('cn_RB'),
      'r1.png': controllerButton('cn_RB'),
      'l2.png': controllerButton('cn_LT'),
      'r2.png': controllerButton('cn_RT'),
      'ls18x18.png': controllerButton('cn_LS'),
      'rs18x18.png': controllerButton('cn_RS'),
      'l318x18.png': controllerButton('cn_LSc'),
      'r318x18.png': controllerButton('cn_RSc'),
      ...dpadImages,
      'select2button.png': controllerButton('cn_back'),
      'startbutton.png': controllerButton('cn_start')
    }
  },
  {
    // Its guides' buttons (found on its guide pages). They load elsewhere, so its others (e.g. the touchpad, its
    // trophies) are kept. Its PlayStation buttons become the Xbox buttons in their place, as PlaystationTrophies' do
    host: 'psnprofiles.com',
    folder: '/lib/img/icons/buttons/',
    loadsElsewhere: true,
    images: {
      'cross.svg': controllerButton('cn_A'),
      'circle.svg': controllerButton('cn_B'),
      'square.svg': controllerButton('cn_X'),
      'triangle.svg': controllerButton('cn_Y'),
      'l1.svg': controllerButton('cn_LB'),
      'r1.svg': controllerButton('cn_RB'),
      'l2.svg': controllerButton('cn_LT'),
      'r2.svg': controllerButton('cn_RT'),
      'l3.svg': controllerButton('cn_LSc'),
      'r3.svg': controllerButton('cn_RSc'),
      'l-stick.svg': controllerButton('cn_LS'),
      'l-stick-u.svg': controllerButton('cn_LSu'),
      'l-stick-d.svg': controllerButton('cn_LSd'),
      'l-stick-l.svg': controllerButton('cn_LSl'),
      'l-stick-r.svg': controllerButton('cn_LSr'),
      'r-stick.svg': controllerButton('cn_RS'),
      'r-stick-u.svg': controllerButton('cn_RSu'),
      'r-stick-d.svg': controllerButton('cn_RSd'),
      'r-stick-l.svg': controllerButton('cn_RSl'),
      'r-stick-r.svg': controllerButton('cn_RSr'),
      'd-up.svg': controllerButton('cn_up'),
      'd-down.svg': controllerButton('cn_down'),
      'd-left.svg': controllerButton('cn_left'),
      'd-right.svg': controllerButton('cn_right'),
      'options.svg': controllerButton('cn_start')
    }
  }
];

// TrueAchievements' own pictures, which a guide site's become: a path on the page's own site, checked once resolved, so
// one climbing out with .. (/images/smiley/../../gamer/…) isn't let through as a TrueAchievements address
const trueAchievementsImagePath = /^\/images\/(?:smiley|controllerbuttons)\//;
const isTrueAchievementsImage = (src: string): boolean =>
  src.startsWith('/') &&
  !src.startsWith('//') &&
  trueAchievementsImagePath.test(URL.parse(src, 'https://www.trueachievements.com/')?.pathname ?? '');

// An address on TrueAchievements written in full (or from //) is requested with the gamer's cookies just the same, so
// only its pictures and its image proxy's are kept
const isTrueAchievementsPicture = (url: URL): boolean =>
  url.hostname === 'ip.trueachievements.com' || trueAchievementsImagePath.test(url.pathname);

// A guide's pictures made absolute to its guide site (baseUrl), and its site's buttons and smilies TrueAchievements'
// own (guideSiteImages). Run when a guide is read and again when it's shown, for guides read by an older version.
const swapInTrueAchievementsImages = (guide: Element, baseUrl: string): void => {
  guide.querySelectorAll('img[src]').forEach((image) => {
    const src = image.getAttribute('src') ?? '';

    if (isTrueAchievementsImage(src)) {
      return;
    }

    // Null where it's no address at all ('http://'): such a picture loses its address in cleanCopied, rather than the
    // whole guide page failing to read
    const url = URL.parse(src, baseUrl);
    if (!url) {
      return;
    }

    // A host's trailing dot ('www.trueachievements.com.') names the same site
    if (onHost(url.hostname.replace(/\.$/, ''), 'trueachievements.com')) {
      if (isTrueAchievementsPicture(url)) {
        image.setAttribute('src', url.href);
      } else {
        image.removeAttribute('src');
      }
      return;
    }

    const file = url.pathname.split('/').pop()?.toLowerCase() ?? '';
    const site = guideSiteImages.find(
      ({ host, folder }) => onHost(url.hostname, host) && url.pathname.startsWith(folder)
    );
    const siteImage = site?.images[file];

    // Its title goes too: the site's name for it can be another button's (a Cross is "X Button")
    if (siteImage) {
      image.setAttribute('src', siteImage.src);
      image.setAttribute('alt', image.getAttribute('alt') || siteImage.alt);
      image.setAttribute('width', siteImage.size[0].toString());
      image.setAttribute('height', siteImage.size[1].toString());
      image.removeAttribute('class');
      image.removeAttribute('title');
      return;
    }

    if (site && !site.loadsElsewhere) {
      image.replaceWith(`(${image.getAttribute('alt') || image.getAttribute('title') || file.replace(/\.\w+$/, '')})`);
      return;
    }

    image.setAttribute('src', url.href);
  });
};

// Guides and reviews are written on the guide sites and shown on TrueAchievements, where the gamer is signed in, so
// only plain formatting is kept: no element that can run, embed or submit anything (their only embeds are YouTube
// videos, which become the site's own lazy videos first), no attribute but these, links and images only to web
// addresses, and of a style only what they use to format text
const unsafeElements =
  'script, style, link, meta, base, iframe, frame, frameset, object, embed, applet, form, input, button, textarea, select, svg, math, template, noscript';
const keptAttributes = ['href', 'src', 'alt', 'title', 'width', 'height', 'align', 'border', 'target', 'style'];
// The Resero Network sites' picture floats (a picture, or a picture with its caption), which copied-body.scss lays out
// as the sites do: the only classes kept
const keptClasses = ['image-style-align-left', 'image-style-align-right'];
const keptStyles = ['text-align', 'text-decoration', 'color'];
// The reviews centre a picture on its own line with display: block and auto side margins (XboxAchievements' Gears of
// War 3 review): that centring is kept on a picture, and no other margin or display. Other elements lose it, as
// display: block would change how a table or an inline block is laid out
const centredBlock = 'display:block;margin-left:auto;margin-right:auto';
const isCentredPicture = (element: Element, style: CSSStyleDeclaration | undefined): boolean =>
  element.tagName === 'IMG' && style?.marginLeft === 'auto' && style.marginRight === 'auto';
export const isWebAddress = (value: string): boolean =>
  ['http:', 'https:'].includes(URL.parse(value, window.location.href)?.protocol ?? '');

// A YouTube video's id, in the address of its old Flash player (youtube.com/v/<id>, sometimes followed by &hl=…
// options)
const youTubePlayerId = /^https?:\/\/(?:www\.)?youtube\.com\/v\/([\w-]{11})(?:[&?#]|$)/;
// A YouTube video's id, in the address of its embedded player (the reviews' lazy-loaded iframes keep it in data-src;
// older reviews' iframes have it in src, with no scheme)
const youTubeEmbedId = /^(?:https?:)?\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})(?:[&?#]|$)/;
const youTubeId = /^[\w-]{11}$/;

// A video in the site's own markup for one (its lazyYT placeholder, shown by YouTubeVideo), keeping only its id
const isVideoPlaceholder = (element: Element): boolean =>
  element.matches('div.lazyYT') && youTubeId.test(element.getAttribute('data-youtube-id') ?? '');

// The id of a YouTube video in an old Flash player (the guides') or an embedded player (the reviews'), if it is one
const youTubeVideoId = (player: Element): string | undefined =>
  player.tagName === 'OBJECT'
    ? (player.getAttribute('data') ?? '').match(youTubePlayerId)?.[1]
    : (player.getAttribute('data-src') || player.getAttribute('src') || '').match(youTubeEmbedId)?.[1];

const cleanCopied = (guide: Element): void => {
  // YouTube players become the site's own lazy videos: the guides' old Flash players, which no browser plays any more,
  // and the reviews' embedded ones, which would otherwise be removed with every iframe
  guide.querySelectorAll('object, iframe').forEach((player) => {
    const id = youTubeVideoId(player);

    if (id) {
      const video = guide.ownerDocument.createElement('div');
      video.className = 'lazyYT';
      video.setAttribute('data-youtube-id', id);
      player.replaceWith(video);
    }
  });

  guide.querySelectorAll(unsafeElements).forEach((element) => element.remove());
  guide.querySelectorAll('*').forEach((element) => {
    if (isVideoPlaceholder(element)) {
      element.replaceChildren();
      [...element.attributes]
        .filter(({ name }) => name !== 'class' && name !== 'data-youtube-id')
        .forEach(({ name }) => element.removeAttribute(name));
      element.className = 'lazyYT';
      return;
    }

    const classes = [...element.classList].filter((name) => keptClasses.includes(name)).join(' ');
    [...element.attributes]
      .filter(({ name }) => !keptAttributes.includes(name.toLowerCase()))
      .forEach(({ name }) => element.removeAttribute(name));
    if (classes) {
      element.setAttribute('class', classes);
    }

    const elementStyle = (element as HTMLElement).style as CSSStyleDeclaration | undefined;
    const style = [
      ...keptStyles
        .map((property) => [property, elementStyle?.getPropertyValue(property)])
        .filter(([, value]) => value)
        .map(([property, value]) => `${property}:${value}`),
      ...(isCentredPicture(element, elementStyle) ? [centredBlock] : [])
    ].join(';');
    element.removeAttribute('style');
    if (style) {
      element.setAttribute('style', style);
    }

    // A link may open in a new tab, without reaching back to this one
    if (element.hasAttribute('target')) {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }

    // Addresses only on links and pictures, the only ones made absolute to the guide site: a relative one left on
    // anything else (a video's src, an area's href) would be requested from TrueAchievements
    if (element.tagName !== 'A') {
      element.removeAttribute('href');
    }
    if (element.tagName !== 'IMG') {
      element.removeAttribute('src');
    }

    ['href', 'src']
      .filter((name) => element.hasAttribute(name) && !isWebAddress(element.getAttribute(name) ?? ''))
      .forEach((name) => element.removeAttribute(name));
  });
};

// Stored HTML cleaned again before it's shown, as a guide read by an older version was cleaned less (and its pictures
// left as the guide site's): baseUrl is its page on the guide site
export const cleanCopiedHtml = (html: string, baseUrl: string): string => {
  const guide = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
  swapInTrueAchievementsImages(guide, baseUrl);
  cleanCopied(guide);
  // Each picture loads as it nears the screen, and is decoded off the main thread: a guide can have dozens, some
  // large. Added once cleaned, which keeps no such attribute
  guide.querySelectorAll('img').forEach((image) => {
    image.setAttribute('loading', 'lazy');
    image.setAttribute('decoding', 'async');
  });

  return guide.innerHTML;
};

// A guide's or review's text, with its links and images made absolute to the guide site (its buttons and smilies
// TrueAchievements' own), and cleaned
export const copiedHtml = (text: Element, baseUrl: string): string => {
  const guide = text.cloneNode(true) as Element;
  guide.querySelectorAll('a[href]').forEach((link) => {
    const url = URL.parse(link.getAttribute('href') ?? '', baseUrl);
    // One that's no address keeps it, for cleanCopied to drop
    if (url) {
      link.setAttribute('href', url.href);
    }
  });
  swapInTrueAchievementsImages(guide, baseUrl);
  cleanCopied(guide);

  return guide.innerHTML.trim();
};

// A link on the guide site, made absolute, or `fallback` (the page it's on) where it's no web address (only web
// addresses are kept, as in the copied text)
export const copiedHref = (link: Element | null, baseUrl: string, fallback: string): string => {
  const url = link && URL.parse(link.getAttribute('href') ?? '', baseUrl);

  return url && isWebAddress(url.href) ? url.href : fallback;
};
