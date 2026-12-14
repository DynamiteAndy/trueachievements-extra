import { httpIntercept } from '@ta-x-fetch';
import * as taxPage from '@ta-x-page';
import { isAppliedLive, settings } from '@ta-x-storage';
import { changeSettingLive, click, find, setHtml, stubPageFetch, tick } from '@ta-x-test';

import { restartTrailer } from './restart-trailer';
import trailerFallback from './trailer-fallback';

describe('game/price/trailer-fallback', () => {
  const setting = settings.game.price.trailerFallback;
  const oldHost = 'https://cdn-dynmedia-1.microsoft.com/';
  const newHost = 'https://cdn.trailers.xboxservices.com/';
  const movedTrailer =
    `${newHost}trailers/00000000-0000-0000-0000-000000000000/is/content/microsoftassets/` +
    '84d3385c-c8fd-4b0c-8a89-44cf516d474b-AVS.m3u8?packagedStreaming=true';

  const addressOf = (input: RequestInfo | URL): string => (input instanceof Request ? input.url : input.toString());

  // Microsoft's servers: nothing at the old address, and at the new one what `atNew` gives. Replaced before the feature
  // listens, so the interceptor wraps it
  const servers = (atNew: (init?: RequestInit) => Promise<Response> = async () => new Response('the trailer')) =>
    stubPageFetch(async (input, init) =>
      addressOf(input).startsWith(newHost) ? atNew(init) : new Response('nothing here', { status: 404 })
    );
  const asked = (pageFetch: ReturnType<typeof servers>): string[] =>
    pageFetch.mock.calls.map(([input]) => addressOf(input));

  const trailer = (): HTMLVideoElement => find<HTMLVideoElement>('#trailer');
  // The address the site gives the trailer, and what its player got when it asked for that
  let address: string;
  let got: Promise<string>;
  // The site's player loading, for a test that needs the time it takes
  let playerLoads: Promise<void> | undefined;

  // The page, with the site's own handler on its trailer. It answers one press: it loads its player (hls.js), which
  // asks for the trailer's address and gives the trailer a stream of its own in the address's place, and starts it
  const openPage = (fixture: string, game: string): void => {
    setHtml(`@ta-x-test-views/game-price/${fixture}.html`, {
      url: `https://www.trueachievements.com/game/${game}/price`
    });
    ({ src: address } = trailer());
    const answered = Promise.withResolvers<string>();
    got = answered.promise;
    const startPlayer = (): void => {
      answered.resolve(fetch(trailer().src).then((answer) => answer.text()));
      trailer().src = 'blob:https://www.trueachievements.com/84d3385c';
      void trailer().play();
    };
    trailer().addEventListener('click', () => void (playerLoads ? playerLoads.then(startPlayer) : startPlayer()), {
      once: true
    });
  };
  const slowPlayer = (): (() => void) => {
    const loaded = Promise.withResolvers<void>();
    playerLoads = loaded.promise;
    return loaded.resolve;
  };

  // Presses the trailer's picture, giving everything that sets off time to finish
  const press = async (): Promise<void> => {
    click(trailer());
    await tick();
    await tick();
  };

  // Presses its player's own button: pause while it's playing, or stuck as it starts, else play. That gives the page no
  // click, only the video's own event
  const pressButton = async (): Promise<void> => {
    if (trailer().paused) {
      void trailer().play();
    } else {
      trailer().pause();
    }
    await tick();
    await tick();
  };

  // Each restart of a stuck trailer: the script that does it in the page. It's in the head, which stays between tests
  const restartScripts = () => [...document.querySelectorAll('#ta-x-restart-trailer')];
  const restarts = (): (string | null)[] => restartScripts().map((script) => script.textContent);
  const restarted = [taxPage.pageScript(restartTrailer, movedTrailer)];
  afterEach(() => restartScripts().forEach((script) => script.remove()));

  // Runs it, stopping it when the test ends
  const run = async (): Promise<void> => {
    onTestFinished(trailerFallback());
    await tick();
  };

  beforeEach(() => {
    playerLoads = undefined;
    openPage('moved-trailer', 'Tunic');
  });

  // Ahead of the site's own handler, though that was there first
  test("should play a trailer Microsoft has moved from its new address, with its file's own path and query", async () => {
    const pageFetch = servers();
    await run();

    await press();

    expect(await got).toBe('the trailer');
    expect(asked(pageFetch)).toEqual([movedTrailer, movedTrailer]);
    expect(restarts()).toEqual([]);
  });

  test('should ask for nothing, and leave the page its own requests, until the trailer is pressed', async () => {
    const pageFetch = servers();

    await run();

    expect(httpIntercept.intercepting).toBe(false);
    expect(pageFetch).not.toHaveBeenCalled();
  });

  test("should give the page its own requests back once the trailer's has gone", async () => {
    const pageFetch = servers();
    const load = slowPlayer();
    await run();

    click(trailer());
    expect(httpIntercept.intercepting).toBe(true);
    load();
    await got;

    expect(httpIntercept.intercepting).toBe(false);
    expect(globalThis.fetch).toBe(pageFetch);
  });

  test("should listen for one request, however often the trailer is pressed while the site's player loads", async () => {
    const pageFetch = servers();
    const load = slowPlayer();
    await run();

    click(trailer());
    click(trailer());
    load();

    expect(await got).toBe('the trailer');
    expect(httpIntercept.intercepting).toBe(false);
    expect(asked(pageFetch)).toEqual([movedTrailer, movedTrailer]);
  });

  test("should leave the page's other requests alone while it waits for the trailer's", async () => {
    const pageFetch = servers();
    const another = `${oldHost}another-file.m3u8`;
    const load = slowPlayer();
    await run();

    click(trailer());
    await fetch(another);
    load();

    expect(await got).toBe('the trailer');
    expect(asked(pageFetch)).toEqual([another, movedTrailer, movedTrailer]);
  });

  // Its button says pause after the first press, as if it were playing, and play after the second
  test.each([
    { when: "hasn't got the file", atNew: async () => new Response(null, { status: 404 }) },
    {
      when: "can't be reached",
      atNew: async () => {
        throw new TypeError('Failed to fetch');
      }
    }
  ])(
    "should leave the trailer's request as the site made it when the new address $when, trying again at each press",
    async ({ atNew }) => {
      const moved = vi
        .fn(async () => new Response('the trailer'))
        .mockImplementationOnce(atNew)
        .mockImplementationOnce(atNew);
      const pageFetch = servers(moved);
      await run();

      await press();
      expect(await got).toBe('nothing here');
      expect(asked(pageFetch)).toEqual([movedTrailer, address]);

      await pressButton();
      expect(asked(pageFetch)).toEqual([movedTrailer, address, movedTrailer]);
      expect(restarts()).toEqual([]);

      await pressButton();
      expect(asked(pageFetch)).toEqual([movedTrailer, address, movedTrailer, movedTrailer]);
      expect(restarts()).toEqual(restarted);
    }
  );

  test('should give up on a new address that never answers', async () => {
    const limit = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
    servers(
      (init) =>
        new Promise((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Too slow', 'TimeoutError')));
        })
    );
    await run();

    await press();
    limit.abort();

    expect(await got).toBe('nothing here');
  });

  test('should leave a trailer the site has the new address for alone, however often it is pressed', async () => {
    openPage('working-trailer', 'Grand-Theft-Auto-VI');
    const pageFetch = servers();
    await run();

    click(trailer());
    expect(httpIntercept.intercepting).toBe(false);
    await got;
    await press();

    expect(asked(pageFetch)).toEqual([address]);
    expect(restarts()).toEqual([]);
  });

  test('should do nothing, without throwing, on a price page with no trailer', async () => {
    trailer().remove();
    vi.spyOn(taxPage, 'waitForElement').mockResolvedValueOnce(null);

    await run();

    expect(httpIntercept.intercepting).toBe(false);
  });

  // The site's handler has gone by then, so the page is given a new player, once
  test.each([
    { where: 'on its picture', pressAgain: press },
    { where: "on its player's button", pressAgain: pressButton }
  ])(
    'should restart a trailer stuck from a press with the setting off, at the next press $where once it is on',
    async ({ pressAgain }) => {
      const pageFetch = servers();
      await run();
      await changeSettingLive(setting, false);
      await press();
      expect(await got).toBe('nothing here');

      await changeSettingLive(setting, true);
      expect(asked(pageFetch)).toEqual([address]);

      await Promise.all([pressAgain(), pressAgain()]);
      await pressAgain();

      expect(asked(pageFetch)).toEqual([address, movedTrailer]);
      expect(restarts()).toEqual(restarted);
      expect(httpIntercept.intercepting).toBe(false);
    }
  );

  // The site pauses the trailer as it hides it
  test('should leave a stuck trailer alone while another picture is showing, until it is pressed again', async () => {
    const pageFetch = servers();
    await run();
    await changeSettingLive(setting, false);
    await press();
    await changeSettingLive(setting, true);

    trailer().style.display = 'none';
    await pressButton();
    expect(asked(pageFetch)).toEqual([address]);

    trailer().style.display = '';
    await pressButton();
    expect(asked(pageFetch)).toEqual([address, movedTrailer]);
    expect(restarts()).toEqual(restarted);
  });

  test('should leave a trailer that plays from the address the site has alone', async () => {
    const pageFetch = servers();
    await run();
    await changeSettingLive(setting, false);
    await press();
    vi.spyOn(trailer(), 'readyState', 'get').mockReturnValue(4);

    await changeSettingLive(setting, true);
    await press();
    await pressButton();

    expect(asked(pageFetch)).toEqual([address]);
    expect(restarts()).toEqual([]);
  });

  test('should leave a trailer loading from its new address alone when turned off and on again', async () => {
    const pageFetch = servers();
    await run();
    await press();
    expect(await got).toBe('the trailer');

    await changeSettingLive(setting, false);
    await changeSettingLive(setting, true);
    expect(trailer().paused).toBe(false);
    await press();
    await pressButton();

    expect(asked(pageFetch)).toEqual([movedTrailer, movedTrailer]);
    expect(restarts()).toEqual([]);
  });

  test('should leave a stuck trailer when turned off while the new address is checked', async () => {
    const answer = Promise.withResolvers<Response>();
    servers(() => answer.promise);
    await run();
    await changeSettingLive(setting, false);
    await press();
    await changeSettingLive(setting, true);

    await press();
    await changeSettingLive(setting, false);
    answer.resolve(new Response('the trailer'));
    await tick();

    expect(restarts()).toEqual([]);
  });

  test("should stop listening when turned off between the press and the player's request", async () => {
    servers();
    slowPlayer();
    await run();
    click(trailer());

    await changeSettingLive(setting, false);

    expect(httpIntercept.intercepting).toBe(false);
  });

  test('should stop waiting for the trailer once stopped', () => {
    const wait = vi.spyOn(taxPage, 'waitForElement').mockReturnValue(new Promise(() => undefined));

    trailerFallback()();

    expect(wait.mock.calls.map(([, options]) => options?.signal?.aborted)).toEqual([true]);
  });

  // Registered, the settings menu's reload notice leaves the setting out (reload-notice.ts)
  test('should be registered as applied live until stopped', () => {
    const stop = trailerFallback();
    expect(isAppliedLive(setting)).toBe(true);

    stop();

    expect(isAppliedLive(setting)).toBe(false);
  });
});
