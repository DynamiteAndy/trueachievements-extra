import * as taxFetch from '@ta-x-fetch';
import { readFixture } from '@ta-x-test';

// For the specs of two achievements sharing a name: Area 86's walkthrough (4543). The game names two achievements
// "Inside the Converter" (309445 on page 2, 309449 on page 3), and First Steps (309453) is on pages 2 and 3
const pagePreviews: Record<string, string> = {
  '29278': 'same-name-achievements-page-2',
  '29269': 'same-name-achievements-page-3'
};

// The walkthrough's preview and the game's achievements page, keyed for fetchPagesByUrl
export const area86Pages = (): Record<string, string> => ({
  'walkthroughpreview.aspx?walkthroughid=4543': readFixture(
    '@ta-x-test-views/staff-walkthrough-preview/area-86-in-progress-whole-page.html'
  ),
  '/game/Area-86/achievements': readFixture('@ta-x-test-views/game-achievements/area-86.html')
});

// The pages' previews, which mark their achievements with their ids. The `refused` page ids answer as Cloudflare does
// when it turns a request away, and `captures` swaps a page's capture. A page with no capture fails the spec, since the
// code treats a failed fetch as refused and would hide it
export const answerPagePreviews = (refused: string[] = [], captures: Record<string, string> = {}) => {
  const unknown: string[] = [];
  onTestFinished(() => {
    expect(unknown, 'page previews fetched with no capture').toEqual([]);
  });
  const previews = { ...pagePreviews, ...captures };

  return vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async (url) => {
    const pageId = /pageid=(\d+)/.exec(url)?.[1] ?? url;
    const capture = previews[pageId];
    if (!capture) {
      unknown.push(url);
      throw new Error(`No page preview capture for ${url}`);
    }
    if (refused.includes(pageId)) {
      throw new Response(null, { status: 403 });
    }

    return new Response(readFixture(`@ta-x-test-views/staff-walkthrough-page-preview/${capture}.html`));
  });
};
