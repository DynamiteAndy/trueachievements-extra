import fs from 'node:fs';
import path from 'node:path';

import { migrations, runMigrations, storageVersionKey } from './migrations';
import { settingsList } from './settings-tree';

// Every value the script keeps in Tampermonkey storage, by key or key prefix, with the file that owns it. Users' data
// lives under these keys, so a key that's renamed or dropped needs a migration (migrations.ts). The settings are
// declared through settingsList(); settings-keys.spec.ts pins their keys and defaults.
const declared: { key: string; prefix?: true; owner: string; holds: string }[] = [
  ...settingsList().map(({ path: settingPath, setting }) => ({
    key: setting.key,
    owner: 'storage/settings-tree.ts',
    holds: `the setting ${settingPath}`
  })),
  {
    key: 'gameAchievementsXboxAchievementsGuideUrl',
    owner: 'features/game/shared/guide-sites/guide-links.ts',
    holds: "each game's linked XboxAchievements guide pages"
  },
  {
    key: 'gameAchievementsPlaystationTrophiesGuideUrl',
    owner: 'features/game/shared/guide-sites/guide-links.ts',
    holds: "each game's linked PlayStationTrophies guide pages"
  },
  {
    key: 'gameAchievementsGamertagNationGuideUrl',
    owner: 'features/game/shared/guide-sites/guide-links.ts',
    holds: "each game's linked GamertagNation guide pages"
  },
  {
    key: 'gameAchievementsPsnProfilesGuideUrl',
    owner: 'features/game/shared/guide-sites/guide-links.ts',
    holds: "each game's linked PSNProfiles trophy guides"
  },
  {
    key: 'gameAchievementsRelatedGuideUrl',
    owner: 'features/game/shared/guide-sites/guide-links.ts',
    holds: "each game's sister site achievement pages (Related Achievements and Trophies) the user imported guides from"
  },
  {
    key: 'walkthroughOwnerProgressUrl',
    owner: 'features/forum/view-thread/show-owner-progress/owner-progress-urls.ts',
    holds:
      "each walkthrough thread's walkthrough page, as kept in Tampermonkey storage, until it's carried over to IndexedDB"
  },
  {
    key: 'previewWalkthroughId',
    owner: 'features/staff/walkthrough/walkthrough-preview/preview-page-walkthroughs.ts',
    holds: "each walkthrough's page ids, as kept in Tampermonkey storage, until they're carried over to IndexedDB"
  },
  {
    key: 'giveawayAutoOptInTried',
    owner: 'features/all-pages/giveaway-auto-opt-in/index.tsx',
    holds: 'the giveaway last posted, so it is posted at most once'
  },
  {
    key: 'giveawayAutoOptInClaimed',
    owner: 'features/all-pages/giveaway-auto-opt-in/index.tsx',
    holds: 'the giveaway a tab is posting and when, so tabs loading together post it once'
  },
  {
    key: 'extraGuidesPickedGuides',
    owner: 'features/game/extra-guides/picked-guides.ts',
    holds: "which of a guide page's guides sharing a title the user picked for each achievement with that title"
  },
  {
    key: 'importedGuides:',
    prefix: true,
    owner: 'features/game/extra-guides/imported-guides.ts',
    holds: "a guide page's guides handed over from a guide site, until a TrueAchievements page takes them"
  },
  {
    key: 'importedReviews:',
    prefix: true,
    owner: 'features/game/extra-reviews/imported-reviews.ts',
    holds: "a review page's review handed over from a guide site, until a TrueAchievements page takes it"
  },
  {
    key: 'ta-x:tab-fetch:',
    prefix: true,
    owner: 'fetch/tab-fetch.ts',
    holds: "a page waited for in a background tab, and its markup once the tab hands it back, until it's read"
  },
  { key: storageVersionKey, owner: 'storage/migrations.ts', holds: 'the version of the last migration run' }
];

// The Tampermonkey storage calls; any file making one must own a declared value (or be setting.ts, stored.ts,
// carry-over.ts or handed-over-pages.ts, which setting(), stored(), carryOverToIndexedDb() and handedOverPages() calls
// go through: the files calling those name their keys, which are checked below wherever they are)
const storageCall = /\bGM_(?:getValue|setValue|deleteValue|listValues|addValueChangeListener)\b/;
// A call that names a key for one of those to store under: stored('…'), a carry-over's legacyKey = '…', or a
// handedOverPages({ prefix: '…' })
const keyNamingCall = /\b(?:stored(?:<[^>]*>)?\(|legacyKey =|handedOverPages(?:<[^>]*>)?\()/;
const storageFiles = [
  'storage/setting.ts',
  'storage/stored.ts',
  'storage/carry-over.ts',
  'features/game/shared/guide-sites/handed-over-pages.ts',
  ...new Set(declared.map(({ owner }) => owner))
];

// Every string passed as a key, directly or through stored(), every legacy key a carry-over names, and every prefix a
// hand-over stores under (only handedOverPages()'s: other options are named prefix too, such as hideRow's)
const literalKeys = (source: string): string[] =>
  [
    ...source.matchAll(
      /\b(?:(?:GM_(?:getValue|setValue|deleteValue)|stored(?:<[^>]*>)?|legacyKey =)\s*\(?|handedOverPages(?:<[^>]*>)?\(\{\s*prefix:)\s*'([^']*)'/g
    )
  ].map(([, key]) => key);

// A hand-over's prefixes, which only their owner may store under
const handOverPrefixes = (source: string): string[] =>
  [...source.matchAll(/\bhandedOverPages(?:<[^>]*>)?\(\{\s*prefix:\s*'([^']*)'/g)].map(([, prefix]) => prefix);

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      return sourceFiles(file);
    }

    return /\.tsx?$/.test(entry.name) && !/\.(spec|bench)\.tsx?$/.test(entry.name) ? [file] : [];
  });

// A file's code without its comments (one mentions GM_setValue in passing)
const code = (file: string): string =>
  fs
    .readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

const src = path.resolve(import.meta.dirname, '..');
const read = (file: string): string => code(path.join(src, file));

// Every file that stores anything: the storage files, and every file naming a key for one of them to store under
const keyFiles = [
  ...new Set([
    ...storageFiles,
    ...sourceFiles(src)
      .filter((file) => keyNamingCall.test(code(file)))
      .map((file) => path.relative(src, file).replaceAll('\\', '/'))
  ])
];

describe('stored values', () => {
  test('are declared once each, and no key falls under a declared prefix', () => {
    const keys = declared.map(({ key }) => key);
    const prefixes = declared.filter(({ prefix }) => prefix).map(({ key }) => key);

    expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([]);
    expect(declared.filter(({ key, prefix }) => !prefix && prefixes.some((start) => key.startsWith(start)))).toEqual(
      []
    );
  });

  test('are only read or written by the files that own them', () => {
    const callers = sourceFiles(src)
      .filter((file) => storageCall.test(code(file)))
      .map((file) => path.relative(src, file).replaceAll('\\', '/'));

    expect(callers.filter((file) => !storageFiles.includes(file))).toEqual([]);
  });

  // A key a file reads or writes without declaring it fails here: declare it above, or add a migration if it's old.
  // Every file storing anything is read: those making the calls, and those naming a key for stored(), a carry-over or
  // a hand-over to store under, wherever they are
  test.each(keyFiles.filter((file) => file !== 'storage/migrations.ts'))('every key %s names is declared', (file) => {
    const keys = declared.map(({ key }) => key);

    expect(literalKeys(read(file)).filter((key) => !keys.includes(key))).toEqual([]);
  });

  // Two hand-overs under one prefix would take each other's pages
  test.each(keyFiles)('%s stores hand-overs only under its own prefixes', (file) => {
    expect(
      handOverPrefixes(read(file)).filter(
        (prefix) => !declared.some(({ key, prefix: isPrefix, owner }) => key === prefix && isPrefix && owner === file)
      )
    ).toEqual([]);
  });

  test.each([
    { source: "stored('walkthroughOwnerProgressUrl', {})", keys: ['walkthroughOwnerProgressUrl'] },
    { source: "stored<string[]>('a', [])", keys: ['a'] },
    { source: "const legacyKey = 'b';", keys: ['b'] },
    { source: "GM_setValue('c', 1)", keys: ['c'] },
    { source: "handedOverPages<ImportedNews>({\n  prefix: 'importedNews:',\n  store: news", keys: ['importedNews:'] },
    // Another option named prefix, as hideRow's, stores nothing
    { source: "hideRow({ prefix: 'Hide', row })", keys: [] }
  ])('should find the keys in $source', ({ source, keys }) => {
    expect(literalKeys(source)).toEqual(keys);
  });

  // So a declaration can't outlive its value
  test.each(declared.filter(({ owner }) => owner !== 'storage/settings-tree.ts'))(
    '$key is still named in $owner',
    ({ key, owner }) => {
      expect(read(owner)).toContain(key === storageVersionKey ? 'storageVersionKey' : `'${key}'`);
    }
  );

  test('survive every migration', () => {
    declared.forEach(({ key, prefix }) => GM_setValue(prefix ? `${key}https://example.com/guide/` : key, '[]'));
    const before = GM_listValues().toSorted();

    runMigrations(migrations);

    expect(GM_listValues().toSorted()).toEqual(before);
  });
});
