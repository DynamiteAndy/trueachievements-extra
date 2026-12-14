import { guidePageFor, reviewPageFor } from './site-pages';

describe('game/shared/guide-sites/site-pages', () => {
  test.each([
    {
      site: 'xbox-achievements',
      input: 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/',
      guide: 'https://www.xboxachievements.com/game/grand-theft-auto-6/guide/',
      review: 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/'
    },
    {
      site: 'xbox-achievements',
      input: 'https://www.xboxachievements.com/game/grand-theft-auto-6/',
      guide: 'https://www.xboxachievements.com/game/grand-theft-auto-6/guide/',
      review: 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/'
    },
    {
      site: 'playstation-trophies',
      input: 'https://playstationtrophies.org/game/outlast/trophies/',
      guide: 'https://www.playstationtrophies.org/game/outlast/guide/',
      review: 'https://www.playstationtrophies.org/game/outlast/review/'
    },
    {
      site: 'gamertag-nation',
      input: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/guides',
      guide: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/guides',
      review: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews'
    }
  ] as const)("should give $site's guide and review pages for $input", ({ site, input, guide, review }) => {
    expect([guidePageFor(site, input), reviewPageFor(site, input)]).toEqual([guide, review]);
  });

  // A PSNProfiles guide is known by its id, wherever the link to it was copied from (the site sends the id alone, and
  // the www. address, on to the guide's full address), and the site has no reviews
  test.each([
    'https://psnprofiles.com/guide/24224-tunic-trophy-guide',
    'https://www.psnprofiles.com/guide/24224-TUNIC-trophy-guide/',
    'https://psnprofiles.com/guide/24224#5-a-stick'
  ])("should give a PSNProfiles guide's page by its id alone for %s, and no review page", (input) => {
    expect([guidePageFor('psnprofiles', input), reviewPageFor('psnprofiles', input)]).toEqual([
      'https://psnprofiles.com/guide/24224',
      null
    ]);
  });

  test.each([
    { site: 'xbox-achievements', input: 'https://www.playstationtrophies.org/game/outlast/review/' },
    { site: 'gamertag-nation', input: 'https://www.gamertagnation.com/games.php?g=lego-pirates&do=guides' },
    { site: 'playstation-trophies', input: 'invalid-url' },
    { site: 'psnprofiles', input: 'https://psnprofiles.com/trophies/18334-tunic' }
  ] as const)("should give no pages for $input, which isn't one of $site's game pages", ({ site, input }) => {
    expect([guidePageFor(site, input), reviewPageFor(site, input)]).toEqual([null, null]);
  });
});
