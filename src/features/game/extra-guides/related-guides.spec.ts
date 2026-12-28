import { readFixture, readFixtureDocument, setSettings, stubPageFetch } from '@ta-x-test';

import { forgetUnlinkedGuidePages, importedGuides } from './imported-guides';
import {
  byScore,
  getRelatedGuides,
  handOverRelatedGuides,
  importRelatedGuides,
  readRelatedGuides,
  readRelatedRows,
  refreshRelatedGuides,
  relatedSection,
  relatedSiteFor,
  removeRelatedGuides,
  type RelatedGuide
} from './related-guides';

describe('game/extra-guides/related-guides', () => {
  const pageUrl = 'https://www.trueachievements.com/a355467/a-friendship-resurrected-achievement';
  const xbox360Url = 'https://www.trueachievements.com/a179383/a-friendship-resurrected-achievement';
  const ps4Url = 'https://www.truetrophies.com/t94736/a-friendship-resurrected-trophy';
  const game = 'Grand-Theft-Auto-V';

  describe('relatedSiteFor', () => {
    test.each([
      ['www.trueachievements.com', 'trueachievements'],
      ['www.truetrophies.com', 'truetrophies'],
      ['truesteamachievements.com', 'truesteamachievements'],
      ['www.truesteamachievements.com', 'truesteamachievements']
    ])('should know %s as %s', (hostname, id) => {
      expect(relatedSiteFor(hostname)?.id).toBe(id);
    });

    test.each(['www.xboxachievements.com', 'nottruetrophies.com'])('should not know %s', (hostname) => {
      expect(relatedSiteFor(hostname)).toBeUndefined();
    });
  });

  describe('relatedSection', () => {
    const sideColumn = (heading: string): Document =>
      new DOMParser().parseFromString(
        readFixture('@ta-x-test-views/achievement-page/a-friendship-resurrected.html').replace(
          '<div>Related Achievements and Trophies</div>',
          `<div>${heading}</div>`
        ),
        'text/html'
      );

    test('should change only the heading of the captured section', () => {
      expect(sideColumn('Related Games').body.innerHTML).toContain('<div>Related Games</div>');
    });

    test.each(['Related Achievements and Trophies', 'Related Achievements', 'Related Trophies'])(
      'should find the section headed %s',
      (heading) => {
        expect(relatedSection(sideColumn(heading))).toBeDefined();
      }
    );

    test.each(['Related Games', 'Related', 'Unlock Percentages'])('should not take a section headed %s', (heading) => {
      expect(relatedSection(sideColumn(heading))).toBeUndefined();
    });

    test('should find a TrueTrophies-only section, which the site heads Related Trophies', () => {
      const page = readFixtureDocument('@ta-x-test-views/achievement-page/with-solutions.html');

      expect(readRelatedRows(page, 'https://www.trueachievements.com/a148402/g-force-agent-achievement')).toEqual([]);
      expect(relatedSection(page)).toBeDefined();
    });
  });

  describe('readRelatedRows', () => {
    test('should read the rows that count guides, on every sister site, with the game as the row writes it', () => {
      const sideColumn = readFixtureDocument('@ta-x-test-views/achievement-page/a-friendship-resurrected.html');

      expect(readRelatedRows(sideColumn, pageUrl)).toEqual([
        { site: 'trueachievements', href: xbox360Url, name: 'Grand Theft Auto V (Xbox 360)', guides: 3 },
        {
          site: 'trueachievements',
          href: 'https://www.trueachievements.com/a195089/a-friendship-resurrected-achievement',
          name: 'Grand Theft Auto V (Xbox One)',
          guides: 2
        },
        {
          site: 'trueachievements',
          href: 'https://www.trueachievements.com/a196169/a-friendship-resurrected-achievement',
          name: 'Grand Theft Auto V (JP) (Xbox One)',
          guides: 1
        },
        { site: 'truetrophies', href: ps4Url, name: 'Grand Theft Auto V (PS4)', guides: 1 },
        {
          site: 'truesteamachievements',
          href: 'https://truesteamachievements.com/a79027/a-friendship-resurrected-achievement',
          name: 'Grand Theft Auto V (PC)',
          guides: 1
        },
        {
          site: 'truesteamachievements',
          href: 'https://truesteamachievements.com/a3085213/a-friendship-resurrected-achievement',
          name: 'Grand Theft Auto V Enhanced (PC)',
          guides: 1
        }
      ]);
    });

    test('should read none from a side column without the section', () => {
      expect(readRelatedRows(new DOMParser().parseFromString('<aside></aside>', 'text/html'), pageUrl)).toEqual([]);
    });
  });

  describe('readRelatedGuides', () => {
    const xbox360Guides = () =>
      readRelatedGuides(readFixtureDocument('@ta-x-test-views/achievement-page/related-solutions.html'), xbox360Url);

    test('should read every solution, linking to it on its page, with its author, votes, comments and when it was posted (not unlocked)', () => {
      const guides = xbox360Guides();

      expect(
        guides.map(({ href, author, authorHref, votes, comments, posted }) => ({
          href,
          author,
          authorHref,
          votes,
          comments,
          posted
        }))
      ).toEqual([
        {
          href: `${xbox360Url}#c670125`,
          author: 'Gamer 1',
          authorHref: 'https://www.trueachievements.com/gamer/Gamer+1',
          votes: { up: 42, down: 8 },
          comments: 4,
          posted: '2013-09-19T00:59:33'
        },
        {
          href: `${xbox360Url}#c670855`,
          author: 'Gamer 5',
          authorHref: 'https://www.trueachievements.com/gamer/Gamer+5',
          votes: { up: 13, down: 6 },
          comments: 0,
          posted: '2013-09-20T23:04:03'
        },
        {
          href: `${xbox360Url}#c669785`,
          author: 'Gamer 6',
          authorHref: 'https://www.trueachievements.com/gamer/Gamer+6',
          votes: { up: 11, down: 10 },
          comments: 2,
          posted: '2013-09-18T03:49:45'
        }
      ]);
      guides.forEach(({ guide }) => expect(guide).not.toBe(''));
    });

    test('should turn the site spoiler, which needs its script, into a details element', () => {
      const [first] = xbox360Guides();
      const body = new DOMParser().parseFromString(first.guide, 'text/html');

      expect(body.querySelector('div.spoiler')).toBeNull();
      expect(body.querySelector('details > summary')?.textContent).toBe('Spoiler');
    });

    test('should read a TrueTrophies page the same way', () => {
      const guides = readRelatedGuides(
        readFixtureDocument('@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html'),
        ps4Url
      );

      expect(guides).toHaveLength(1);
      expect(guides[0]).toMatchObject({
        href: `${ps4Url}#c32315`,
        author: 'Gamer 1',
        authorHref: 'https://www.truetrophies.com/gamer/Gamer+1',
        posted: '2018-04-13T21:53:35'
      });
    });

    // Its links have no www., so the guide's address keeps the page's
    test('should read a TrueSteamAchievements page the same way', () => {
      const pcUrl = 'https://truesteamachievements.com/a79027/a-friendship-resurrected-achievement';
      const guides = readRelatedGuides(
        readFixtureDocument('@ta-x-test-views/truesteamachievements-achievement/a-friendship-resurrected.html'),
        pcUrl
      );

      expect(guides).toHaveLength(1);
      expect(guides[0]).toMatchObject({
        href: `${pcUrl}#c7880`,
        author: 'Gamer 1',
        authorHref: 'https://truesteamachievements.com/gamer/Gamer+1',
        posted: '2016-12-30T23:19:33',
        votes: { up: 0, down: 0 }
      });
    });
  });

  describe('byScore', () => {
    const guide = (up: number, down: number, posted?: string): RelatedGuide => ({
      title: '',
      href: `#${up}-${down}-${posted ?? ''}`,
      guide: '',
      votes: { up, down },
      ...(posted ? { posted } : {})
    });

    test('should put the highest score (up votes less down votes) first, then the oldest of the same score', () => {
      const newerTen = guide(12, 2, '2020-01-01T00:00:00');
      const olderTen = guide(10, 0, '2014-01-01T00:00:00');
      const best = guide(30, 1, '2022-01-01T00:00:00');
      const negative = guide(0, 3, '2010-01-01T00:00:00');

      expect([negative, newerTen, best, olderTen].sort(byScore)).toEqual([best, olderTen, newerTen, negative]);
    });
  });

  describe('importRelatedGuides', () => {
    test("should fetch a TrueAchievements version's page and keep its solutions under its address", async () => {
      const pageFetch = stubPageFetch(() =>
        Promise.resolve(new Response(readFixture('@ta-x-test-views/achievement-page/related-solutions.html')))
      );

      await importRelatedGuides(game, xbox360Url);

      expect(pageFetch).toHaveBeenCalledOnce();
      expect(await importedGuides.get(`${xbox360Url}/`)).toHaveLength(3);
      expect(JSON.parse(String(GM_getValue('gameAchievementsRelatedGuideUrl')))).toEqual([[game, [`${xbox360Url}/`]]]);
    });

    // Clearing the site's data takes the stored guides, but not the links Tampermonkey keeps
    test('should link a version once when it is imported again with its guides gone', async () => {
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([[game, [`${xbox360Url}/`]]]));
      stubPageFetch(() =>
        Promise.resolve(new Response(readFixture('@ta-x-test-views/achievement-page/related-solutions.html')))
      );

      await importRelatedGuides(game, xbox360Url);

      expect(JSON.parse(String(GM_getValue('gameAchievementsRelatedGuideUrl')))).toEqual([[game, [`${xbox360Url}/`]]]);
    });
  });

  describe('removeRelatedGuides', () => {
    test("should unlink a version's page from the game and forget its guides, as removing a guide link does", async () => {
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([[game, [`${ps4Url}/`]]]));
      await importedGuides.set(`${ps4Url}/`, []);

      await removeRelatedGuides(game, ps4Url);

      expect(JSON.parse(String(GM_getValue('gameAchievementsRelatedGuideUrl')))).toEqual([]);
      expect(await importedGuides.get(`${ps4Url}/`)).toBeNull();
    });

    test('should keep its guides while another game still links its page', async () => {
      GM_setValue(
        'gameAchievementsRelatedGuideUrl',
        JSON.stringify([
          [game, [`${ps4Url}/`]],
          ['Grand-Theft-Auto-V-Enhanced', [`${ps4Url}/`]]
        ])
      );
      await importedGuides.set(`${ps4Url}/`, []);

      await removeRelatedGuides(game, ps4Url);

      expect(JSON.parse(String(GM_getValue('gameAchievementsRelatedGuideUrl')))).toEqual([
        ['Grand-Theft-Auto-V-Enhanced', [`${ps4Url}/`]]
      ]);
      expect(await importedGuides.get(`${ps4Url}/`)).toEqual([]);
    });
  });

  describe('handOverRelatedGuides', () => {
    const page = () => readFixtureDocument('@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html');

    test('should hand nothing over from a page never imported, so browsing the site stores nothing', async () => {
      handOverRelatedGuides(page(), ps4Url);

      expect(GM_getValue(`importedGuides:${ps4Url}/`)).toBeUndefined();
      expect(await getRelatedGuides(ps4Url)).toBeNull();
    });

    test("should hand an imported version's solutions over on each visit, as a guide site's page does", async () => {
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([[game, [`${ps4Url}/`]]]));
      await importedGuides.set(`${ps4Url}/`, []);

      handOverRelatedGuides(page(), ps4Url);

      expect(await getRelatedGuides(ps4Url)).toHaveLength(1);
    });
  });

  describe('refreshRelatedGuides', () => {
    const page = () => readFixtureDocument('@ta-x-test-views/achievement-page/related-solutions.html');

    test("should store an imported TrueAchievements version's solutions again when it's visited", async () => {
      setSettings({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true });
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([[game, [`${xbox360Url}/`]]]));
      await importedGuides.set(`${xbox360Url}/`, []);

      await refreshRelatedGuides(page(), xbox360Url);

      expect(await importedGuides.get(`${xbox360Url}/`)).toHaveLength(3);
    });

    test.each([
      ['never imported', true, []],
      ['imported, with the site turned off', false, [`${xbox360Url}/`]]
    ])('should store nothing from a version %s', async (_case, enabled, imported) => {
      setSettings({ 'game.extraGuides.showRelatedTrueAchievementsGuides': enabled });
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([[game, imported]]));

      await refreshRelatedGuides(page(), xbox360Url);

      expect(await importedGuides.get(`${xbox360Url}/`)).toBeNull();
    });
  });

  describe('forgetUnlinkedGuidePages', () => {
    test("should forget an imported version's guides once no game links it, as a guide site's page is", async () => {
      await importedGuides.set(`${xbox360Url}/`, []);
      await importedGuides.set(`${ps4Url}/`, []);
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([[game, [`${ps4Url}/`]]]));

      await forgetUnlinkedGuidePages();

      expect(await importedGuides.get(`${xbox360Url}/`)).toBeNull();
      expect(await importedGuides.get(`${ps4Url}/`)).toEqual([]);
    });
  });
});
