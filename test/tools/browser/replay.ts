// Replays a page saved whole from the live site (dist/replay/, never committed: it has the gamer's details) in a real
// browser with no network, and times it with the dev build off and at each settings preset (src/dev/tab-preset.ts).
// Every request is answered from the save after the time it took live; one with no saved answer, or that reaches the
// proxy (offline.ts) and isn't Chrome's own, fails the run. `--each` times each feature on its own too. Run with
// `node test/tools/browser/replay.ts <save.json> [--each] [--repeats 5] [--cpu 4] [--headed] [--browser <path>]` after
// `pnpm run build:dev`
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import type { Page } from 'playwright-core';

import { debugFilename, devFilename } from '../../../build/metadata.ts';

import { openOffline } from './offline.ts';
import { atDocumentStart, headerOf, migratedStorage, tampermonkey } from './userscript.ts';

interface Save {
  page: string;
  files: { url: string; type: string; body: string }[];
  timings: { url: string; wait: number }[];
  // The account parts the site keeps in localStorage
  storage: Record<string, string>;
}

interface Timing {
  loaf: number;
  blocking: number;
  dcl: number;
  load: number;
  shift: number;
  nodes: number;
  running: string | undefined;
}

// Nothing here asks another site for anything, or posts the page back
const features = {
  base: 'off',
  set: {
    'allPages.stickyHeader.enabled': true,
    'allPages.stickyHeader.remainStuck': true,
    'allPages.emojis': true,
    'allPages.oneClickVideos': true,
    'game.achievements.individualProgress': true,
    'game.achievements.collapsibleGroups': true,
    'game.achievements.leaderboardLinks': true
  }
};

// A setting that does nothing without its parent is timed with it
const parents: Record<string, string> = { 'allPages.stickyHeader.remainStuck': 'allPages.stickyHeader.enabled' };

const runs: Record<string, Record<string, string>> = {
  'script off': { 'ta-x-preset': '{"script":"off"}' },
  'features off': { 'ta-x-preset': '{"base":"off"}' },
  'features on': { 'ta-x-preset': JSON.stringify(features) }
};

// Account requests that only answer a POST, so weren't saved, and what isn't the page's own work
const emptyAnswers = /\/true-api\/livehtml\/|\/tgn\/|\/cdn-cgi\/|cloudflareinsights/;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    repeats: { type: 'string', default: '5' },
    cpu: { type: 'string', default: '1' },
    each: { type: 'boolean', default: false },
    headed: { type: 'boolean', default: false },
    browser: { type: 'string' }
  }
});
if (values.each) {
  Object.keys(features.set).forEach((key) => {
    const set = Object.fromEntries([parents[key], key].filter(Boolean).map((name) => [name, true]));
    runs[key] = { 'ta-x-preset': JSON.stringify({ base: 'off', set }) };
  });
}

const root = path.resolve(import.meta.dirname, '../../..');
const save = JSON.parse(readFileSync(positionals[0], 'utf8')) as Save;
const script = readFileSync(path.join(root, 'dist', debugFilename), 'utf8');
const header = headerOf(readFileSync(path.join(root, 'dist', devFilename('dev')), 'utf8'));

const files = new Map(save.files.map(({ url, type, body }) => [url, { type, body: Buffer.from(body, 'base64') }]));
const waits = new Map(save.timings.map(({ url, wait: ms }) => [url, ms]));
// Asked with a query that depends on the account's region, so matched by its path
const prices = '/ajaxfunctions.aspx/ContentRecord_Regional_Cached';
const savedPrices = save.files.find(({ url }) => new URL(url).pathname === prices)?.url ?? '';
const html = files.get(save.page)?.body.toString() ?? '';
const gamer = /gamerid=(\d+)/i.exec(html)?.[1] ?? '1';

const { context, escaped, close } = await openOffline(values.browser, !values.headed);
// The site only looks for these to tell that someone is signed in: their values were never saved
await context.addCookies(
  Object.entries({ GamerID: gamer, TrueGamingIdentity: 'x', UserHash: 'x', HashKey: 'x' }).map(([name, value]) => ({
    name,
    value,
    domain: '.trueachievements.com',
    path: '/'
  }))
);

// They expire within the hour, and the page would ask for them again
const inAnHour = new Date(Date.now() + 3_600_000).toISOString();
const storage = Object.fromEntries(
  Object.entries(save.storage).map(([key, value]) => [
    key,
    value.replace(/"expiry":"[^"]+"/g, `"expiry":"${inAnHour}"`)
  ])
);

// Chrome's own: it connects early to the site it is sent to, before a request can be answered here, and asks Google about
// the page's forms. The proxy refuses both, so they're listed without failing the run
const chromesOwn = new Set([`${new URL(save.page).hostname}:443`, 'content-autofill.googleapis.com:443']);

const unanswered = new Set<string>();
const errors = new Set<string>();

// What a page can be asked once it has settled, the same live as here
const read = async (): Promise<Timing> => {
  const entries = (type: string): Promise<PerformanceEntry[]> =>
    new Promise((resolve) => {
      new PerformanceObserver((list, observer) => {
        observer.disconnect();
        resolve(list.getEntries());
      }).observe({ type, buffered: true });
      setTimeout(() => resolve([]), 400);
    });
  const frames = (await entries('long-animation-frame')) as (PerformanceEntry & { blockingDuration: number })[];
  const shifts = (await entries('layout-shift')) as (PerformanceEntry & { value: number })[];
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];

  return {
    loaf: frames.reduce((sum, { duration }) => sum + duration, 0),
    blocking: frames.reduce((sum, { blockingDuration }) => sum + blockingDuration, 0),
    dcl: navigation.domContentLoadedEventEnd - navigation.responseStart,
    load: navigation.loadEventEnd - navigation.responseStart,
    shift: shifts.reduce((sum, { value }) => sum + value, 0),
    nodes: document.querySelectorAll('*').length,
    running: document.documentElement.dataset.taXRunning
  };
};

const replay = async <T>(
  tab: Record<string, string>,
  stored: Record<string, unknown>,
  settled: (page: Page) => Promise<T>
): Promise<T> => {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1200, height: 1785 });
  page.on('pageerror', (error) => errors.add(error.message));
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    const saved = new URL(url).pathname === prices ? savedPrices : url;
    const file = files.get(saved);
    if (file) {
      await wait(url === save.page ? 0 : (waits.get(saved) ?? 0));
      await route.fulfill({ contentType: file.type, body: file.body });
    } else if (emptyAnswers.test(url)) {
      await route.fulfill({ contentType: 'text/plain', body: '' });
    } else {
      const { host, pathname } = new URL(url);
      unanswered.add(`${route.request().method()} ${host}${pathname}`);
      await route.abort('blockedbyclient');
    }
  });

  await page.addInitScript(
    ({ keys, kept }) => {
      Object.entries(keys).forEach(([key, value]) => sessionStorage.setItem(key, value));
      Object.entries(kept).forEach(([key, value]) => localStorage.setItem(key, value));
      Object.assign(window, { unsafeWindow: window });
    },
    { keys: tab, kept: storage }
  );
  await page.addInitScript(tampermonkey, { stored, ...header });
  await page.addInitScript({ content: atDocumentStart(script) });
  const devtools = await context.newCDPSession(page);
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: Number(values.cpu) });

  await page.goto(save.page, { waitUntil: 'load' });
  await wait(4000);
  const answer = await settled(page);
  await page.close();

  return answer;
};

const timings = new Map<string, Timing[]>(Object.keys(runs).map((name) => [name, []]));
// One unmeasured load first: the browser's own start-up isn't the page's, and nor are the migrations a new install runs
const migrated = await replay(runs['features off'], {}, migratedStorage);

for (let repeat = 0; repeat < Number(values.repeats); repeat += 1) {
  // Each round starts on a different run, so nothing is always measured first
  const names = Object.keys(runs);
  for (const name of [...names.slice(repeat % names.length), ...names.slice(0, repeat % names.length)]) {
    // One at a time: runs side by side would slow each other
    // oxlint-disable-next-line no-await-in-loop
    timings.get(name)?.push(await replay(runs[name], migrated, (page) => page.evaluate(read)));
  }
}
await close();

const middle = (numbers: number[]): string => {
  const sorted = [...numbers].sort((a, b) => a - b);
  return `${sorted[Math.floor(sorted.length / 2)].toFixed(0)} (${sorted[0].toFixed(0)}-${sorted.at(-1)?.toFixed(0)})`;
};

timings.forEach((all, name) =>
  console.log(
    [
      name.padEnd(40),
      ...(['loaf', 'blocking', 'dcl', 'load', 'nodes'] as const).map(
        (key) => `${key} ${middle(all.map((timing) => timing[key]))}`
      ),
      `shift ${Math.max(...all.map(({ shift }) => shift)).toFixed(4)}`,
      `running: ${all[0].running}`
    ].join(' | ')
  )
);
unanswered.forEach((request) => console.log(`UNANSWERED ${request}`));
const unexpected = [...escaped].filter((host) => !chromesOwn.has(host));
escaped.forEach((host) =>
  console.log(`${chromesOwn.has(host) ? 'REFUSED, MADE BY CHROME' : 'REACHED THE PROXY (refused)'} ${host}`)
);
errors.forEach((error) => console.log(`PAGE ERROR ${error}`));
process.exitCode = unanswered.size + unexpected.length > 0 ? 1 : 0;
