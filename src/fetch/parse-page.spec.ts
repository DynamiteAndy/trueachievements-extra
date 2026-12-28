import { readFixture } from '@ta-x-test';

import { parsePage } from './parse-page';

describe('fetch/parse-page', () => {
  test("should parse a page without its banner's <source media>, which Chrome would keep the page in memory for", () => {
    const html = readFixture('@ta-x-test-views/game-achievements/won-with-dlc.html');
    const served = new DOMParser().parseFromString(html, 'text/html');
    const rows = served.querySelectorAll('.ach-panels > li').length;
    expect(served.querySelector('source[media]')).not.toBeNull();
    expect(rows).toBeGreaterThan(0);

    const page = parsePage(html);

    expect(page.querySelector('source[media]')).toBeNull();
    expect(page.querySelectorAll('.ach-panels > li')).toHaveLength(rows);
  });
});
