import { readFixtureDocument } from '@ta-x-test';

import { readGamePlatforms } from './game-platforms';

describe('staff/walkthrough/shared/game-platforms', () => {
  test.each([
    ['viva-pinata-for-walkthrough.html', ['Xbox 360']],
    ['viva-pinata-gfwl-for-walkthrough.html', ['Games For Windows Live']]
  ])("should read the game's platform from %s's Game Information", (page, platforms) => {
    expect(readGamePlatforms(readFixtureDocument(`@ta-x-test-views/game-achievements/${page}`))).toEqual(platforms);
  });

  test('should read each of several platforms, without the note after them', () => {
    expect(
      readGamePlatforms(readFixtureDocument('@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html'))
    ).toEqual(['Xbox One', 'Xbox Series X|S', 'Windows']);
  });

  test('should give no platforms when the page has no Game Information', () => {
    expect(readGamePlatforms(readFixtureDocument('@ta-x-test-views/game-achievements/won-with-dlc.html'))).toEqual([]);
  });
});
