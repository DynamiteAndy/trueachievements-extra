// Dev builds only. Records the site's answers to its own requests in capture mode (the script is off, so they're the
// page's: a staff editor's AutoSave, an ajaxfunctions call, a page that isn't found) for specs and stories to answer
// with, rather than writing them by hand. It listens through http-intercept, adding a listener and nothing else, and
// saves what it heard as <name>.json, the signed-in gamer taken out as in a fixture (gamer.ts).
import { httpIntercept } from '@ta-x-fetch';

import { blankGamer, checkNoGamer, readGamer, readScore, replaceGamer } from './gamer';
import { loremMarkup } from './prose';

export type Recorded = {
  method: string;
  // From the site's root for its own addresses, in full for another site's
  url: string;
  requestBody?: string;
  status: number;
  contentType: string;
  body: string;
};

export type Recording = {
  // How many answers it has heard so far
  count: () => number;
  // How many answers couldn't be read (a fetch the page cancelled partway), left out of the file; known once stopped
  lost: () => number;
  // Stops listening and returns the file: the answers in the order they came, the gamer taken out
  stop: () => Promise<string>;
};

// A form body's view state, written as its name as in a fixture (condense.ts): base64 the gamer check can't read
const shortenViewState = (body: string): string =>
  body.replace(/(^|&)(__VIEWSTATE|__EVENTVALIDATION)=[^&]*/g, '$1$2=$2');

// A JSON body's markup values (a walkthrough editor's AutoSave content) given lorem ipsum, as people's writing is in a
// fixture (prose.ts). Written back only if one changed, so other bodies stay as they were sent
const loremSent = (body: string): string => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return body;
  }
  let changed = false;
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') {
      if (!value.trimStart().startsWith('<')) {
        return value;
      }
      const next = loremMarkup(value);
      changed ||= next !== value;
      return next;
    }
    if (Array.isArray(value)) {
      return value.map(walk);
    }
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)]));
    }
    return value;
  };
  const next = walk(parsed);
  return changed ? JSON.stringify(next) : body;
};

// The signed-in gamer's score (readScore) and the HashKey cookie the site's requests carry, written as 0 and HashKey.
// The score is sent as the first part of request keys (the gamer header's, score_n_n_n), and is only replaced there
// or written with its thousands commas, so a small score's digits elsewhere in a request stay as they are
const secretsOf = (page: Document): ((text: string) => string) => {
  const score = readScore(page);
  const hashKey = /(?:^|;\s*)HashKey=([^;]+)/.exec(page.cookie)?.[1];
  const formatted = score ? Number(score).toLocaleString('en-GB') : '';
  const scorePattern = score
    ? new RegExp(
        `(?<=^|["=/])${score}(?=(?:_\\d+){2})${formatted.includes(',') ? `|(?<![\\d,])${formatted}(?![\\d,])` : ''}`,
        'g'
      )
    : undefined;
  return (text) => {
    const scored = scorePattern ? text.replace(scorePattern, '0') : text;
    return hashKey ? scored.replaceAll(hashKey, 'HashKey') : scored;
  };
};

// An answer that is markup (a page, the side column's ?sbonly=1, which the site sends as text/plain), treated as a
// fixture is (condense.ts, gamer.ts): long hidden values such as the view state written as the input's name, the
// signed-in gamer's panel, score and picture blanked. Written back only if something changed, so other markup stays
// as it came
const longValue = 300;
const scrubMarkup = (body: string, signedIn: boolean): string => {
  const trimmed = body.trimStart();
  if (!/^<[!a-z]/i.test(trimmed)) {
    return body;
  }
  const whole = /^<(!doctype|html)/i.test(trimmed);
  const page = new DOMParser().parseFromString(whole ? body : `<template>${body}</template>`, 'text/html');
  const root = whole ? page : (page.querySelector('template') as HTMLTemplateElement).content;
  let changed = false;
  for (const input of root.querySelectorAll('input[type="hidden"]')) {
    const name = input.getAttribute('name') ?? '';
    if ((input.getAttribute('value') ?? '').length > longValue) {
      input.setAttribute('value', name);
      changed = true;
    }
  }
  changed = (signedIn && blankGamer(root)) || changed;
  if (!changed) {
    return body;
  }
  if (!whole) {
    return (page.querySelector('template') as HTMLTemplateElement).innerHTML;
  }
  const doctype = page.doctype ? `<!DOCTYPE ${page.doctype.name}>\n` : '';
  return `${doctype}${page.documentElement.outerHTML}`;
};

// Another site's answers (ads, analytics) are left out unless `match` names that site
const namesSite = (match: string, url: URL): boolean => match.includes(url.hostname.replace(/^www\./, ''));

// Listens for answers to the site's requests whose address contains `match` (all of them if empty, signed out only)
export const startRecording = (page: Document, match: string): Recording => {
  const gamer = readGamer(page);
  const signedIn = Boolean(gamer.id || gamer.tags.length);
  // Signed in, every request would bring the gamer's panel and messages along, not only what's under test
  if (signedIn && !match) {
    throw new Error('signed in, give the addresses to record: the requests under test, not every one');
  }
  const heard: Promise<Recorded | undefined>[] = [];
  let lost = 0;
  // The address to record a request under, or undefined for one not wanted
  const wanted = (req: Request): URL | undefined => {
    if (match && !req.url.includes(match)) {
      return undefined;
    }
    const url = new URL(req.url, page.location.href);
    return url.origin === page.location.origin || (match && namesSite(match, url)) ? url : undefined;
  };
  // A page's fetch() has sent its request by the time the answer comes, so a POST's body is read on the way out
  const sentBodies = new WeakMap<Request, Promise<string>>();
  const stopRequests = httpIntercept.onRequest(({ req }) => {
    if (req.method !== 'GET' && req.method !== 'HEAD' && wanted(req)) {
      sentBodies.set(req, req.clone().text());
    }
  });
  const stopResponses = httpIntercept.onResponse(({ req, res }) => {
    const url = wanted(req);
    // A request that failed has no answer to save
    if (!url || res.type === 'error') {
      return;
    }
    // Copies, read in the background, so the page gets its answer as it would
    const requestBody =
      req.method === 'GET' || req.method === 'HEAD'
        ? undefined
        : (sentBodies.get(req) ?? (req.bodyUsed ? undefined : req.clone().text()));
    const response = res.clone();
    heard.push(
      (async (): Promise<Recorded> => {
        const sent = requestBody === undefined ? undefined : await requestBody.catch(() => undefined);
        return {
          method: req.method,
          url: url.origin === page.location.origin ? `${url.pathname}${url.search}` : url.href,
          // A body already used up by the time it's heard is left out rather than the answer dropped
          ...(sent === undefined ? {} : { requestBody: loremSent(shortenViewState(sent)) }),
          status: response.status,
          contentType: response.headers.get('content-type') ?? '',
          body: scrubMarkup(await response.text(), signedIn)
        };
      })().catch(() => {
        lost += 1;
        return undefined;
      })
    );
  });
  const stopListening = (): void => {
    stopRequests();
    stopResponses();
  };
  return {
    count: () => heard.length,
    lost: () => lost,
    stop: async () => {
      stopListening();
      const scrubSecrets = secretsOf(page);
      // Each text replaced before JSON escapes it, then the whole file for a body that is JSON itself
      const scrubbed = (await Promise.all(heard))
        .filter((answer): answer is Recorded => answer !== undefined)
        .map(({ url, requestBody, body, ...rest }) => ({
          ...rest,
          url: scrubSecrets(replaceGamer(url, gamer)),
          ...(requestBody === undefined ? {} : { requestBody: scrubSecrets(replaceGamer(requestBody, gamer)) }),
          body: scrubSecrets(replaceGamer(body, gamer))
        }));
      const file = replaceGamer(JSON.stringify(scrubbed, null, 2), gamer);
      checkNoGamer(file, gamer);
      return `${file}\n`;
    }
  };
};
