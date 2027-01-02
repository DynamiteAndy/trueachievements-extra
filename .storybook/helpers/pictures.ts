// A guide's or staff review's pictures, as read from its site, as the placeholder, as story captures show gamers' and
// games': the page is a spec's fixture too, which keeps them for the reader's specs. Its wide copy, as the sites'
// pictures are 16:9 screenshots whose shape sets the text's and a video's layout around them; in full, as the reader
// makes them absolute to the site. PSNProfiles' controller buttons stay, as the guide's text reads with them
const sitePicture = new URL('/images/placeholder/thumb-ta-wide.svg', location.origin).href;

// XboxAchievements' old reviews show their scores as pictures, a thin bar each, under a heading that's a picture too: the
// placeholder with no shape of its own, at the size the site's shows, as a screenshot's shape would set the lines
// between them far apart
const scorePicture = new URL('/images/placeholder/thumb-ta-fill.svg', location.origin).href;
const scorePictureSizes: [address: RegExp, width: number, height: number][] = [
  [/\/(?:audio|visuals|playability|delivery|achievements)\d+\.jpg$/, 500, 50],
  [/\/verdict\.jpg$/, 500, 72],
  [/\/summary\.jpg$/, 110, 30],
  [/\/GTA-online-review\.png$/, 490, 35]
];

export const standInSitePictures = (html: string): string => {
  const body = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
  for (const picture of body.querySelectorAll('img:not(.input)')) {
    const address = picture.getAttribute('src') ?? '';
    const score = scorePictureSizes.find(([scoreAddress]) => scoreAddress.test(address));
    picture.setAttribute('src', score ? scorePicture : sitePicture);
    if (score) {
      const [, width, height] = score;
      // Some give their width in curly quotes, which browsers ignore
      const shown = Number(picture.getAttribute('width')) || width;
      picture.setAttribute('width', `${shown}`);
      picture.setAttribute('height', `${Math.round((shown * height) / width)}`);
    }
  }
  return body.innerHTML;
};
