import {
  fetchDocumentsThroughMemoizeFetch,
  find,
  readFixture,
  readFixtureDocument,
  required,
  setHtml
} from '@ta-x-test';

import { answerPagePreviews, area86Pages } from '../shared/row-achievements.spec-helpers';

import { achievementsSection, fetchPages, populate } from './populate-aside-content.spec-helpers';
import { rememberPages } from './preview-page-walkthroughs';

// Area 86's walkthrough (4543, in progress): the game names two achievements "Inside the Converter", one on page 2 and
// one on page 3, and First Steps is on both pages. Opened on page 3's preview, its id remembered from an earlier one
describe('staff/walkthrough/walkthrough-preview/populate-aside-content with two achievements sharing a name', () => {
  const items = (): [string | null, string, string | null][] =>
    [...required(achievementsSection()).querySelectorAll('ul li')].map((item) => [
      item.getAttribute('data-i'),
      find('a, span', item).textContent.trim(),
      item.querySelector('a')?.getAttribute('href') ?? null
    ]);

  const open = async (
    managePage = readFixture('@ta-x-test-views/staff-manage-walkthrough/same-name-achievements.html')
  ) => {
    await rememberPages('4543', ['29225', '29278', '29269']);
    fetchPages({
      'managewalkthrough.aspx?walkthroughid=4543': managePage,
      ...area86Pages()
    });

    await populate();
    await vi.waitFor(() => expect(achievementsSection()).not.toBeNull());
  };

  beforeEach(() => {
    fetchDocumentsThroughMemoizeFetch();
    // A page preview's frame (page 2's, at page 3's address: the aside reads nothing from it but the address's page id)
    setHtml('@ta-x-test-views/staff-walkthrough-page-preview/area-86-in-progress-page.html', {
      url: 'https://www.trueachievements.com/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29269'
    });
  });

  test('should link each of the two to the page it is on, by the ids its pages give it', async () => {
    answerPagePreviews();

    await open();

    expect(items()).toEqual([
      ['309445', 'Inside the Converter', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309445'],
      // On two pages, linked to its first
      ['309453', 'First Steps', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309453'],
      ['309449', 'Inside the Converter', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29269#ap309449']
    ]);
  });

  // Both on page 2, page 3's (309449) on page 3 too
  test('should link each of two on one page to that page, and one on two pages to its first', async () => {
    answerPagePreviews([], { '29278': 'same-name-both-on-page-2' });

    await open(readFixture('@ta-x-test-views/staff-manage-walkthrough/same-name-both-on-page-2.html'));

    expect(items()).toEqual([
      ['309445', 'Inside the Converter', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309445'],
      ['309449', 'Inside the Converter', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309449'],
      ['309453', 'First Steps', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309453']
    ]);
  });

  // As though the walkthrough covered only page 3's: page 2's row gone from its manage page
  test('should link a name the table lists once to the page of the one it covers, by its id, leaving out the other', async () => {
    answerPagePreviews();
    const managePage = readFixtureDocument('@ta-x-test-views/staff-manage-walkthrough/same-name-achievements.html');
    find('#scrolllstWalkthroughAchievementID tr', managePage).remove();

    await open(managePage.documentElement.outerHTML);

    expect(items()).toEqual([
      ['309453', 'First Steps', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309453'],
      ['309449', 'Inside the Converter', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29269#ap309449']
    ]);
  });

  test("should list the two without a page when their pages' previews can't be read", async () => {
    answerPagePreviews(['29278', '29269']);

    await open();

    // Which page each is on can't be told, so they come last, not linked
    expect(items().map(([id, , href]) => [id, href])).toEqual([
      ['309453', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309453'],
      ['309445', null],
      ['309449', null]
    ]);
  });

  test("should list the two without a page when only one of their pages' previews can be read", async () => {
    answerPagePreviews(['29269']);

    await open();

    // Page 2's alone can't say which page the other is on, so both come last, not linked
    expect(items().map(([id, , href]) => [id, href])).toEqual([
      ['309453', '/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278#ap309453'],
      ['309445', null],
      ['309449', null]
    ]);
  });
});
