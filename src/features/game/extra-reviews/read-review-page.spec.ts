import { setHtml, setSettings, stillParsing, tick } from '@ta-x-test';

import { importTabUrl } from '../shared';

import { getImportedReview } from './imported-reviews';
import { readReviewPage } from './read-review-page';

describe('game/extra-reviews/read-review-page', () => {
  const sites = [
    {
      site: 'XboxAchievements',
      fixture: 'xbox-achievements-review/gta-6.html',
      url: 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/',
      setting: 'game.extraReviews.showXboxAchievementsReviews',
      kind: 'staff'
    },
    {
      site: 'PlaystationTrophies',
      fixture: 'playstation-trophies-review/adventure-time.html',
      url: 'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/',
      setting: 'game.extraReviews.showPlaystationTrophiesReviews',
      kind: 'staff'
    },
    {
      site: 'Gamertag Nation',
      fixture: 'gamertag-nation-reviews/gta-vi.html',
      url: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews',
      setting: 'game.extraReviews.showGamertagNationReviews',
      kind: 'players'
    }
  ];

  test.each(sites)(
    "should hand $site's review over once the page is parsed, while its reviews are on",
    async ({ fixture, url, setting, kind }) => {
      setHtml(`@ta-x-test-views/${fixture}`, { url });
      setSettings({ [setting]: true });
      const parse = stillParsing();

      const reading = readReviewPage();
      await tick();
      expect(GM_listValues().filter((key) => key.startsWith('importedReviews:'))).toEqual([]);

      parse();
      await reading;

      expect((await getImportedReview(url))?.kind).toBe(kind);
    }
  );

  test.each(sites)(
    'should hand nothing over from $site while its reviews are off',
    async ({ fixture, url, setting }) => {
      setHtml(`@ta-x-test-views/${fixture}`, { url });
      setSettings({ [setting]: false });

      await readReviewPage();

      expect(GM_listValues().filter((key) => key.startsWith('importedReviews:'))).toEqual([]);
    }
  );

  test("should link a review with no link of its own to its page, without the marker of an import's tab", async () => {
    const url = 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews';
    setHtml('@ta-x-test-views/gamertag-nation-reviews/gta-vi.html', { url: importTabUrl(url) });
    document.querySelectorAll('strong > a').forEach((link) => link.setAttribute('href', 'http://'));
    setSettings({ 'game.extraReviews.showGamertagNationReviews': true });

    await readReviewPage();

    const saved = JSON.stringify(await getImportedReview(url));
    expect(saved).toContain(`"href":"${url}"`);
    expect(saved).not.toContain('ta-x-import');
  });

  test("should hand over that there's no review on the site's 404 page, so an import waiting for it finishes", async () => {
    const url = 'https://www.xboxachievements.com/game/outlast/review/';
    setHtml('@ta-x-test-views/xbox-achievements-review/not-found.html', { url });
    setSettings({ 'game.extraReviews.showXboxAchievementsReviews': true });

    await readReviewPage();

    expect((await getImportedReview(url))?.kind).toBe('not-found');
  });

  test("should hand nothing over from Cloudflare's check, nor from a guide page", async () => {
    setSettings({ 'game.extraReviews.showPlaystationTrophiesReviews': true });
    setHtml('@ta-x-test-views/playstation-trophies-guide/cloudflare-check.html', {
      url: 'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/'
    });
    await readReviewPage();
    setHtml('@ta-x-test-views/playstation-trophies-guide/g-force.html', {
      url: 'https://www.playstationtrophies.org/game/g-force/guide/'
    });
    await readReviewPage();

    expect(GM_listValues().filter((key) => key.startsWith('importedReviews:'))).toEqual([]);
  });
});
