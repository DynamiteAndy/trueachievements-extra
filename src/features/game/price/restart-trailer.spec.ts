import vm from 'node:vm';

import { pageScript } from '@ta-x-page';

import { restartTrailer } from './restart-trailer';

// Run from its source in a context holding only the page's globals, as it is in the page
describe('game/price restartTrailer', () => {
  const address = 'https://cdn.trailers.xboxservices.com/trailers/trailer.m3u8';

  // Runs it in a page with the trailer and the site's player, recording what each is told; `play` is what starting gives
  const restart = (
    page: { player?: boolean; trailer?: boolean; showing?: boolean; play?: () => Promise<void> } = {}
  ): string[] => {
    const { player = true, trailer: hasTrailer = true, showing = true, play = async () => undefined } = page;
    const calls: string[] = [];
    const trailer = {
      checkVisibility: () => showing,
      play: () => {
        calls.push('play');
        return play();
      }
    };
    const Hls = class {
      loadSource(source: string): void {
        calls.push(`load ${source}`);
      }

      attachMedia(media: unknown): void {
        calls.push(media === trailer ? 'attach to the trailer' : 'attach to something else');
      }
    };

    vm.runInNewContext(pageScript(restartTrailer, address), {
      window: player ? { Hls } : {},
      document: { querySelector: (selector: string) => (hasTrailer && selector === '#trailer' ? trailer : null) }
    });
    return calls;
  };

  test("should give the trailer a new one of the site's players, at the address, and start it", () => {
    expect(restart()).toEqual([`load ${address}`, 'attach to the trailer', 'play']);
  });

  test('should not start it out of sight, when another picture is showing by then', () => {
    expect(restart({ showing: false })).toEqual([`load ${address}`, 'attach to the trailer']);
  });

  test("should leave a browser's refusal to start it by itself to the next press, with no error in the page", async () => {
    const refused = vi.fn();
    process.on('unhandledRejection', refused);
    onTestFinished(() => void process.off('unhandledRejection', refused));

    restart({ play: () => Promise.reject(new DOMException('Press it first', 'NotAllowedError')) });
    await new Promise((resolve) => setTimeout(resolve));

    expect(refused).not.toHaveBeenCalled();
  });

  test.each([
    { missing: "the site's player", page: { player: false } },
    { missing: 'the trailer', page: { trailer: false } }
  ])('should do nothing, without throwing, on a page without $missing', ({ page }) => {
    expect(restart(page)).toEqual([]);
  });
});
