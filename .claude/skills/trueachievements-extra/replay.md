# Replaying a saved page offline

[replay.ts](../../../test/tools/browser/replay.ts) opens a page saved whole from the live site in a throwaway browser with no network, and times it with the dev build off, with every feature off and with a set of features on ([settings-preset.ts](../../../src/dev/settings-preset.ts)). Nothing reaches the site, so repeat it as often as a check needs.

- **Use it for** bugs, before and after a change, and finding the feature that slows a page. **Not for what a user feels:** its times run well below live ones, so confirm a figure that matters on the live site.
- **A fixture can't replace a save:** captures are condensed (few rows, little of the site's CSS, none of its scripts), so per-row work hardly shows.

## Running it

After `pnpm run build:dev`, one replay at a time, with nothing else heavy running:

`node test/tools/browser/replay.ts dist/replay/<page>.json [--each] [--repeats 5] [--cpu 4] [--headed]`

- `--each` times each feature on its own too; `--cpu 4` slows the processor four times; `--headed` shows the window, which times closer to live. The features it turns on are the `features` list in the file.
- `Page crashed` or `Target crashed` with error code `-1073741819` is what a run looks like when something kills it, such as a shell `timeout` around the command running out: check for a time limit before looking for a bug. Give a long run room, or fewer `--repeats`.
- Each figure is the middle one of the repeats, with the lowest and highest: a difference inside that range is noise.
- `UNANSWERED` is a request the save has no answer for, and `REACHED THE PROXY` one the page made past it: both fail the run. `REFUSED, MADE BY CHROME` is Chrome's own and doesn't.

## Saving a page

**A save holds the gamer's name, id and other gamers' details.** It belongs in `dist/replay/` (git-ignored): never commit it, quote it or send it anywhere.

It takes one page load, then a second request for the page and a few for files the browser no longer has. Ask first, as for any live load.

1. In the user's Chrome, signed in, set the preset for the features the replay will turn on (live-site.md → "Changing our settings for a check") and load the page, so what they ask for is saved too.
2. Once it has settled, run this in `javascript_tool`, with the file's name filled in. It blanks the values of the sign-in cookies wherever they appear, and downloads one file:

```js
const name = '<page>';
// Paths a replay listed as UNANSWERED
const extra = [];
const cookies = document.cookie.split('; ').map((cookie) => [cookie.split('=')[0], cookie.slice(cookie.indexOf('=') + 1)]);
const secrets = cookies
  .filter(([key, value]) => value.length >= (/UserHash|GamerToken|HashKey|TrueGamingIdentity/.test(key) ? 4 : 12))
  .flatMap(([, value]) => {
    try {
      return [value, decodeURIComponent(value)];
    } catch {
      return [value];
    }
  });
const isSecret = (text) => secrets.some((secret) => text.includes(secret));
const blank = (text) => secrets.reduce((rest, secret) => rest.split(secret).join('x'), text);
const base64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let text = '';
  for (let at = 0; at < bytes.length; at += 32768) text += String.fromCharCode(...bytes.subarray(at, at + 32768));
  return btoa(text);
};
const asked = performance.getEntriesByType('resource').filter((entry) => {
  const { host, pathname } = new URL(entry.name);
  return host === location.host && !/\/tgn\/|\/cdn-cgi\//.test(pathname) && entry.initiatorType !== 'beacon' && !isSecret(entry.name);
});
const page = location.href.split('#')[0];
const urls = new Map([[page, 'no-store']]);
for (const { name: url, initiatorType } of asked) {
  if (!urls.has(url)) urls.set(url, /fetch|xmlhttprequest/.test(initiatorType) ? 'default' : 'force-cache');
}
for (const path of extra) urls.set(new URL(path, page).href, 'force-cache');
const files = [];
const failed = [];
for (const [url, cache] of urls) {
  const response = await fetch(url, { cache }).catch(() => null);
  if (!response?.ok) {
    failed.push(`${new URL(url).pathname} ${response?.status ?? 'refused'}`);
    continue;
  }
  const type = response.headers.get('content-type') ?? '';
  const isText = /text|json|javascript|xml/.test(type);
  const body = isText ? new TextEncoder().encode(blank(await response.text())) : await response.arrayBuffer();
  files.push({ url, type, body: base64(body) });
}
const timings = asked.map((entry) => ({ url: entry.name, wait: Math.round(entry.responseEnd - entry.startTime) }));
const storage = Object.fromEntries(
  Object.keys(localStorage).filter((key) => key.startsWith('lh_')).map((key) => [key, blank(localStorage.getItem(key))])
);
const save = new Blob([JSON.stringify({ page, saved: new Date().toISOString(), files, timings, storage })]);
const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(save), download: `ta-replay-${name}.json` });
link.click();
JSON.stringify({ files: files.length, megabytes: (save.size / 1048576).toFixed(1), failed });
```

3. `failed` should list only the account requests that answer a POST alone (`/true-api/livehtml/…`, 405), which the replay answers with nothing.
4. Move the download to `dist/replay/<page>.json`, remove the preset, and replay it once: add any `UNANSWERED` path to `extra` and save again.
