// Flags fixtures the live site has moved on from: fetches each fixture's page (the address on its header's first line)
// signed out, and lists the fixture's elements whose tag and classes no live element has any more. Text, ids and
// attributes aren't compared, only structure; a fixture is condensed, so what it left out is never missed. A fixture
// captured signed in (its header says so) can list the parts only a signed-in page has: those aren't moves.
// Read-only: it reads test/html and fetches pages, nothing else. A site that answers with Cloudflare's check (or
// refuses) is reported and skipped for the rest of the run, never worked around.
// Run with `node test/tools/compare-live/compare.ts [fixture or folder under test/html ...]` (all of them by default).
// The sites answer a script's fetch with Cloudflare's check, so most runs need the page saved from a browser instead:
// `node test/tools/compare-live/compare.ts <fixture> --saved <the page saved as HTML>` compares with that, fetching
// nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Window } from 'happy-dom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../html');

// One page at a time, a second apart, so the sites see an ordinary visitor
const pause = 1000;

const fixturesIn = (target: string): string[] => {
  const full = path.resolve(root, target);
  if (fs.statSync(full).isDirectory()) {
    return fs.readdirSync(full).flatMap((name) => fixturesIn(path.join(full, name)));
  }

  return full.endsWith('.html') ? [full] : [];
};

const parse = (html: string): Document => {
  const window = new Window({ settings: { disableJavaScriptFileLoading: true } });
  window.document.write(html);
  return window.document as unknown as Document;
};

// An element's tag and its classes (ours, ta-x-, left out: a fixture can be captured with the script running)
const signature = (element: Element): string =>
  [
    element.tagName.toLowerCase(),
    ...[...element.classList]
      .filter((name) => !name.startsWith('ta-x-'))
      .sort()
      .map((name) => `.${name}`)
  ].join('');

const signatures = (document: Document): Set<string> =>
  new Set(
    [...(document.body?.querySelectorAll('*') ?? [])]
      .filter((element) => !element.closest('script, style, svg, template'))
      .map(signature)
  );

const looksBlocked = (response: Response, html: string): boolean =>
  !response.ok || /cf-chl|challenge-platform|Just a moment\.\.\./.test(html);

// Lists the fixture's signatures the live page lacks; true when there are any
const report = (name: string, html: string, live: string): boolean => {
  const liveSignatures = signatures(parse(live));
  const missing = [...signatures(parse(html))].filter((sig) => !liveSignatures.has(sig));
  const signedIn = /signed in/i.test(html.slice(0, html.indexOf('-->')));
  if (missing.length === 0) {
    console.log(`${name}: matches`);
    return false;
  }

  console.log(`${name}: ${missing.length} not on the live page${signedIn ? ' (captured signed in)' : ''}`);
  for (const sig of missing) {
    console.log(`  ${sig}`);
  }
  return true;
};

const blockedHosts = new Set<string>();
const args = process.argv.slice(2);
const savedAt = args.indexOf('--saved');
const saved = savedAt === -1 ? undefined : fs.readFileSync(path.resolve(args[savedAt + 1]), 'utf8');
const targets = savedAt === -1 ? args : args.filter((_, index) => index !== savedAt && index !== savedAt + 1);
const fixtures = (targets.length > 0 ? targets : ['.']).flatMap(fixturesIn).sort();
let flagged = 0;

for (const fixture of fixtures) {
  const name = path.relative(root, fixture).replaceAll('\\', '/');
  const html = fs.readFileSync(fixture, 'utf8');
  const header = /^<!--\s*([^\n]*)/.exec(html)?.[1] ?? '';
  const address = /^(https?:\/\/\S+?),?\s/.exec(`${header} `)?.[1];
  if (!address) {
    console.log(`${name}: no address on its header, skipped`);
    continue;
  }

  const { host } = new URL(address);
  if (saved !== undefined) {
    flagged += report(name, html, saved) ? 1 : 0;
    continue;
  }

  if (blockedHosts.has(host)) {
    console.log(`${name}: ${host} blocked earlier, skipped`);
    continue;
  }

  await new Promise((resolve) => setTimeout(resolve, pause));
  let live: string;
  try {
    const response = await fetch(address, { redirect: 'follow' });
    live = await response.text();
    if (looksBlocked(response, live)) {
      blockedHosts.add(host);
      console.log(
        `${name}: ${host} answered ${response.status}${live.includes('cf-') ? ' (Cloudflare)' : ''}; skipping it`
      );
      continue;
    }
  } catch (error) {
    console.log(`${name}: fetch failed (${String(error)})`);
    continue;
  }

  flagged += report(name, html, live) ? 1 : 0;
}

console.log(`\n${fixtures.length} fixtures, ${flagged} flagged`);
