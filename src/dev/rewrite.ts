// Dev builds only (the dev entry runs this before the script; the release build never includes it).
//
// Changes the script's own requests before they go out, and the pages it's sent back, so a live check can fake a value
// (a made-up GameID sent, a page that names two achievements alike) without a temporary build. The changes are
// httpIntercept listeners (`modify()`); httpIntercept patches the page's fetch, which the script's own requests
// (fetchOk) don't pass through, so this wraps the script's fetch and runs the listeners over each request and response
// itself.
//
// Rules are read from sessionStorage at each request, so they last for the tab and are set from the page's console:
//   sessionStorage.setItem('ta-x-rewrite-requests', JSON.stringify([
//     { url: 'GameCollection_UpdateGame', find: '"GameID":"1234"', replace: '"GameID":"999999999"' }
//   ]))
//   sessionStorage.setItem('ta-x-rewrite-responses', JSON.stringify([
//     { url: '/game/Viva-Pinata/achievements', find: '>Longevity<', replace: '>Twin<' }
//   ]))
// A rule applies when the URL contains `url`; every `find` in the body sent, or the body received, becomes `replace`.
// A response rule with `challenge: true` answers with Cloudflare's "Just a moment…" check instead (a 403 marked as a
// challenge), for checking what the script does when the check stops a fetch:
//   sessionStorage.setItem('ta-x-rewrite-responses', JSON.stringify([{ url: '/wishlist?sale=1', challenge: true }]))
// Remove the keys to stop.
import { httpIntercept, type HttpRequestEvent, type HttpResponseEvent } from '@ta-x-fetch';
import { logger } from '@ta-x-lib';

export const requestsKey = 'ta-x-rewrite-requests';
export const responsesKey = 'ta-x-rewrite-responses';

interface Rule {
  url: string;
  find?: string;
  replace?: string;
  challenge?: boolean;
}

const readRules = (key: string): Rule[] => {
  try {
    const rules: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]');
    return Array.isArray(rules) ? (rules as Rule[]) : [];
  } catch (error) {
    logger.error('rewrite', `${key} isn't a JSON list of rules`, error);
    return [];
  }
};

const rulesFor = (key: string, url: string): Rule[] => readRules(key).filter((rule) => url.includes(rule.url));

const applyRules = (rules: Rule[], body: string): string =>
  rules.reduce(
    (changed, { find, replace = '' }) => (find === undefined ? changed : changed.replaceAll(find, replace)),
    body
  );

// The request listener: sends the request with every matching rule's `find` replaced in its body
export const rewriteRequest = async ({ req, modify }: HttpRequestEvent): Promise<void> => {
  const rules = rulesFor(requestsKey, req.url);
  if (rules.length === 0) {
    return;
  }

  const body = await req.clone().text();
  const rewritten = applyRules(rules, body);
  if (rewritten === body) {
    return;
  }

  logger.info('rewrite', `changed the body sent to ${req.url}`, { from: body, to: rewritten });
  // Built from its parts, not `new Request(req, { body })`, which happy-dom answers with the old body
  await modify(
    () =>
      new Request(req.url, {
        method: req.method,
        headers: req.headers,
        body: rewritten,
        credentials: req.credentials,
        mode: req.mode,
        cache: req.cache,
        redirect: req.redirect,
        referrerPolicy: req.referrerPolicy,
        signal: req.signal
      })
  );
};

// The response listener: gives the script the response with every matching rule's `find` replaced in its body
export const rewriteResponse = async ({ req, res, modify }: HttpResponseEvent): Promise<void> => {
  const rules = rulesFor(responsesKey, req.url);
  if (rules.length === 0) {
    return;
  }

  if (rules.some(({ challenge }) => challenge === true)) {
    logger.info('rewrite', `answered ${req.url} with Cloudflare's check`);
    await modify(() => new Response('', { status: 403, headers: { 'cf-mitigated': 'challenge' } }));
    return;
  }

  const body = await res.clone().text();
  const rewritten = applyRules(rules, body);
  if (rewritten === body) {
    return;
  }

  logger.info('rewrite', `changed the body received from ${req.url}`);
  const changed = new Response(rewritten, { status: res.status, statusText: res.statusText, headers: res.headers });
  // A new response has no address of its own, and features read the address a page was fetched from, after redirects
  await modify(() =>
    Object.defineProperties(changed, { url: { value: res.url }, redirected: { value: res.redirected } })
  );
};

const realFetch = globalThis.fetch.bind(globalThis);
let inFlight = 0;
let stopListening = (): void => undefined;
globalThis.fetch = async (input, init) => {
  // No rules: the request goes as the caller made it
  if (readRules(requestsKey).length === 0 && readRules(responsesKey).length === 0) {
    return realFetch(input, init);
  }

  // One pair of listeners while any of our requests is going out, so the page's fetch isn't left patched and two
  // requests at once don't each run the other's copy
  if (inFlight === 0) {
    const stopRequests = httpIntercept.onRequest(rewriteRequest);
    const stopResponses = httpIntercept.onResponse(rewriteResponse);
    stopListening = () => {
      stopRequests();
      stopResponses();
    };
  }
  inFlight++;
  try {
    const req = await httpIntercept.applyRequestListeners(new Request(input, init));
    return await httpIntercept.applyResponseListeners(req, await realFetch(req));
  } finally {
    inFlight--;
    if (inFlight === 0) {
      stopListening();
    }
  }
};
