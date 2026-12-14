// Draws every story of the built Storybook in both themes, play steps included, and lists those that fail and what the
// accessibility check (Storybook's own, axe) finds in our elements. Run with `pnpm test:stories [part of a story's id]
// [--browser <path to a Chromium>] [--tabs 4]`, which builds Storybook first; it exits with an error if it finds any.
// It can't see what only shows after a click or while an element has the keyboard's focus
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { openOffline } from './offline.ts';

interface AxeViolation {
  id: string;
  nodes: { target: string[] }[];
}

// How a story ended: the event Storybook's preview sent, and what it said
interface StoryEnd {
  event: string;
  error?: string;
  violations: AxeViolation[];
}

interface StoryWindow {
  storyEnd: Promise<StoryEnd>;
  __STORYBOOK_ADDONS_CHANNEL__?: { on: (event: string, listener: (detail?: StoryDetail) => void) => void };
}

interface StoryDetail {
  status?: string;
  title?: string;
  message?: string;
  reporters?: { type: string; result?: { violations?: AxeViolation[] } }[];
}

// What the check finds inside our elements that's the site's own markup or colours, which we leave as they are: the
// rule, and the class of ours it's in
const theSites: Record<string, string[]> = {
  'aria-allowed-attr': ['ta-x-sticky-header'],
  'color-contrast': ['ta-x-hoverable-paragraphs'],
  'empty-table-header': ['ta-x-accordion-content'],
  'image-alt': ['ta-x-manage-container'],
  'image-redundant-alt': ['ta-x-manage-action-buttons-row', 'ta-x-walkthrough-page-container'],
  label: ['ta-x-manage-container'],
  'link-name': ['ta-x-walkthrough-page-container'],
  'select-name': ['ta-x-walkthrough-page-container']
};
// Links the site tells apart from the text around them by colour alone, everywhere: ours look the same on purpose
const theSitesEverywhere = ['link-in-text-block'];
// Its editor comes from the site itself, which this never reaches
const needsTheSite = ['staff-walkthrough-edit-walkthrough-page-editwalkthroughpage--whole-page'];

const {
  values,
  positionals: [only = '']
} = parseArgs({
  allowPositionals: true,
  options: { browser: { type: 'string' }, tabs: { type: 'string', default: '4' } }
});
const root = path.resolve(import.meta.dirname, '../../../dist/storybook');
const origin = 'http://stories.invalid';
const types: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};

const { entries } = JSON.parse(readFileSync(path.join(root, 'index.json'), 'utf8')) as {
  entries: Record<string, { id: string; type: string }>;
};
const queue = Object.values(entries)
  .filter(({ id, type }) => type === 'story' && id.includes(only) && !needsTheSite.includes(id))
  .flatMap(({ id }) => ['normal', 'dark'].map((theme) => ({ id, theme })));
const total = queue.length;
if (total === 0) {
  throw new Error(`No story's id has "${only}" in it`);
}
const failed: string[] = [];
const faults = new Map<string, Set<string>>();

const { context, close } = await openOffline(values.browser);

await context.route('**/*', (route) => {
  const url = new URL(route.request().url());
  const file = path.join(root, decodeURIComponent(url.pathname));

  return url.origin === origin && path.extname(file) && existsSync(file)
    ? route.fulfill({ contentType: types[path.extname(file)] ?? 'application/octet-stream', body: readFileSync(file) })
    : route.abort('blockedbyclient');
});

// Storybook's preview says on its channel how a story ended. The channel is there before any story starts
await context.addInitScript(() => {
  const page = window as unknown as StoryWindow;
  page.storyEnd = new Promise((resolve) => {
    const looking = setInterval(() => {
      const channel = page.__STORYBOOK_ADDONS_CHANNEL__;
      if (!channel) {
        return;
      }

      clearInterval(looking);
      channel.on('storyFinished', (detail) =>
        resolve({
          event: 'storyFinished',
          error: detail?.status === 'error' ? 'its play step or a check failed' : undefined,
          violations: detail?.reporters?.flatMap(({ result }) => result?.violations ?? []) ?? []
        })
      );
      [
        'storyErrored',
        'storyThrewException',
        'storyMissing',
        'playFunctionThrewException',
        'unhandledErrorsWhilePlaying'
      ].forEach((event) =>
        channel.on(event, (detail) =>
          resolve({ event, error: detail?.title ?? detail?.message ?? event, violations: [] })
        )
      );
    }, 5);
  });
});

// The closest class of ours around an element the check named, none for the site's own page
const ourClass = (target: string): string | undefined => {
  const ours = document.querySelector(target)?.closest('[class*="ta-x-"]:not(body)');

  return ours ? [...ours.classList].find((name) => name.startsWith('ta-x-')) : undefined;
};

const drawStories = async (): Promise<void> => {
  const tab = await context.newPage();
  let threw: string[] = [];
  tab.on('pageerror', (error) => threw.push(error.message));

  for (let story = queue.shift(); story; story = queue.shift()) {
    const { id, theme } = story;
    threw = [];
    await tab.goto(`${origin}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'commit' });
    const end = await Promise.race([
      // Throws when the story takes the tab to another page
      tab
        .evaluate(() => (window as unknown as StoryWindow).storyEnd)
        .catch((error: unknown): StoryEnd => ({ event: 'none', error: String(error), violations: [] })),
      new Promise<StoryEnd>((resolve) => {
        setTimeout(resolve, 20_000, { event: 'none', error: 'never finished', violations: [] }).unref();
      })
    ]);

    const wrong = [end.error, ...threw].filter(Boolean);
    if (wrong.length > 0) {
      failed.push(`${id} (${theme}): ${wrong.join('; ').slice(0, 300)}`);
    }

    for (const { id: rule, nodes } of end.violations.filter((found) => !theSitesEverywhere.includes(found.id))) {
      for (const { target } of nodes) {
        // A target in a frame or a shadow root has more than one part: none of ours are in either
        const place = target.length === 1 ? await tab.evaluate(ourClass, target[0]) : undefined;
        if (place && !theSites[rule]?.includes(place)) {
          const fault = `${rule} in .${place}`;
          faults.set(fault, (faults.get(fault) ?? new Set()).add(`${id} (${theme}): ${target[0]}`));
        }
      }
    }
  }
};

await Promise.all(Array.from({ length: Number(values.tabs) }, drawStories));
await close();

console.log(`${total} drawn (each story in both themes), ${failed.length} failed`);
failed.forEach((line) => console.log(`  ${line}`));
console.log(`Accessibility: ${faults.size} kinds of fault in our elements`);
faults.forEach((places, fault) => {
  const shown = [...places].slice(0, 6);
  const more = places.size > shown.length ? [`and ${places.size - shown.length} more`] : [];
  console.log([`  ${fault}`, ...shown, ...more].join('\n    '));
});
console.log(`Left out, as they load part of the site: ${needsTheSite.join(', ')}`);
process.exitCode = failed.length > 0 || faults.size > 0 ? 1 : 0;
