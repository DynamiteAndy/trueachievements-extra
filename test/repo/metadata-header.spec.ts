import { createMetadata, header } from '../../build/metadata';
import {
  guideSiteDetails,
  guidePageFor,
  reviewPageFor,
  type GuideSiteId
} from '../../src/features/game/shared/guide-sites/site-pages';

import type { UserscriptMetadata } from '../../build/metadata';

describe('build/metadata header', () => {
  const metadata = (overrides: Partial<UserscriptMetadata> = {}): UserscriptMetadata => ({
    ...createMetadata('prod'),
    match: ['https://a.example/*', 'https://b.example/*'],
    grant: ['GM_getValue'],
    require: [],
    ...overrides
  });
  const entryLines = (text: string): string[] => text.split('\n').slice(1, -1);

  test('should wrap the lines in the userscript markers', () => {
    const lines = header(metadata()).split('\n');

    expect(lines[0]).toBe('// ==UserScript==');
    expect(lines.at(-1)).toBe('// ==/UserScript==');
  });

  test('should start every value three spaces after the longest key', () => {
    const entries = entryLines(header(metadata())).map((line) => /^\/\/ @(\S+)( +)(\S.*)$/.exec(line));
    const width = Math.max(...entries.map((entry) => entry?.[1].length ?? 0)) + 3;

    expect(entries.every((entry) => entry !== null && entry[1].length + entry[2].length === width)).toBe(true);
  });

  test('should give one line for each value of a list', () => {
    const matches = entryLines(header(metadata())).filter((line) => line.startsWith('// @match '));

    expect(matches.map((line) => line.split(/\s+/).at(-1))).toEqual(['https://a.example/*', 'https://b.example/*']);
  });

  // Installs update from the latest GitHub Release; dist/ on main keeps only the release that moved them there
  test.each([
    ['prod', 'trueachievements-extras.user.js'],
    ['prod-min', 'trueachievements-extras.min.user.js']
  ] as const)('should point the %s script at its file in the latest GitHub Release', (variant, file) => {
    const { updateURL, downloadURL } = createMetadata(variant);
    const expected = `https://github.com/dynamiteandy/trueachievements-extra/releases/latest/download/${file}`;

    expect(updateURL).toBe(expected);
    expect(downloadURL).toBe(expected);
  });

  test.each(['dev', 'dev-firefox'] as const)('should give the %s script no update URLs', (variant) => {
    const { updateURL, downloadURL } = createMetadata(variant);

    expect(updateURL).toBeUndefined();
    expect(downloadURL).toBeUndefined();
  });

  // Firefox extensions can't read a file:// address
  test('should load the debug build from disk, and from the local server in Firefox', () => {
    expect(createMetadata('dev').require).toEqual([
      expect.stringMatching(/^file:\/\/\/.*\/dist\/trueachievements-extras\.debug\.js$/)
    ]);
    expect(createMetadata('dev-firefox').require).toEqual(['http://localhost:8788/trueachievements-extras.debug.js']);
  });

  test('should leave out undefined entries and empty lists', () => {
    const text = header(metadata({ updateURL: undefined, downloadURL: undefined, description: 'x' }));

    expect(text).not.toContain('@updateURL');
    expect(text).not.toContain('@downloadURL');
    expect(text).not.toContain('@require');
    expect(text).toContain('\n// @description   x\n');
  });

  // Each guide site's pages block background requests, so the script reads them where the user's browser opens them:
  // a site missing from @match is never read, and its imports wait for good with every spec passing
  const sites = Object.values(guideSiteDetails);
  // A @match pattern as Tampermonkey reads it: * stands for any text, and a host of *.site is the site or any of its
  // subdomains
  const matched = (url: string): boolean =>
    createMetadata('prod').match.some((pattern) =>
      new RegExp(
        `^${pattern
          .replaceAll(/[.+?^${}()|[\]\\]/g, '\\$&')
          .replace('://*\\.', '://(?:[^/]+\\.)?')
          .replaceAll('*', '.*')}$`
      ).test(url)
    );
  // An address of the site's that gives its pages for a game: a game page, or for PSNProfiles a guide of its own
  const sample = (id: GuideSiteId, host: string): string =>
    id === 'psnprofiles' ? 'https://psnprofiles.com/guide/24224' : `https://www.${host}/game/any/`;
  // The page the script reads, as the site gives it and without its trailing slash
  const expectMatched = (page: string | null): void => {
    expect(page).not.toBeNull();
    const pages = page === null ? [] : [page, page.replace(/\/$/, '')];
    expect(pages.filter((url) => !matched(url))).toEqual([]);
  };

  test.each(sites)("should match $name's guide pages", ({ id, host }) => {
    expectMatched(guidePageFor(id, sample(id, host)));
  });

  // The sister sites' achievement pages that an achievement page's Related rows link to, and none of their other pages
  test.each([
    'https://www.truetrophies.com/t65971/a-friendship-resurrected-trophy',
    'https://truesteamachievements.com/a79027/a-friendship-resurrected-achievement',
    'https://www.truesteamachievements.com/a79027/a-friendship-resurrected-achievement?showguides=1'
  ])('should match the sister achievement page %s', (url) => {
    expect(matched(url)).toBe(true);
  });

  test.each([
    'https://www.truetrophies.com/trophies',
    'https://www.truetrophies.com/top-gamers',
    'https://truesteamachievements.com/achievements',
    'https://truesteamachievements.com/about',
    'https://notxboxachievements.com/game/any/guide/'
  ])("shouldn't match the sister site's other page %s", (url) => {
    expect(matched(url)).toBe(false);
  });

  // The sites with reviews (PSNProfiles has none)
  test.each(sites.filter(({ id }) => id !== 'psnprofiles'))("should match $name's review pages", ({ id, host }) => {
    expectMatched(reviewPageFor(id, sample(id, host)));
  });
});
