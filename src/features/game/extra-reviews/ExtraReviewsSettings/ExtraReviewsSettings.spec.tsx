import { find, getAccordions, getSettings, mountInPage, setSettings } from '@ta-x-test';
import { SettingsStyles } from '@ta-x-ui';

import { ExtraReviewsSettings } from './ExtraReviewsSettings';

describe('game/extra-reviews/ExtraReviewsSettings', () => {
  test('should show a setting per guide site, each saving to its own', () => {
    expect(getSettings(<ExtraReviewsSettings />)).toEqual([
      ['ta-x-game-extra-reviews-show-xbox-achievements-reviews', 'game.extraReviews.showXboxAchievementsReviews'],
      ['ta-x-game-extra-reviews-show-playstation-trophies-reviews', 'game.extraReviews.showPlaystationTrophiesReviews'],
      ['ta-x-game-extra-reviews-show-gamertag-nation-reviews', 'game.extraReviews.showGamertagNationReviews']
    ]);
  });

  test('should put them in an accordion', () => {
    expect(getAccordions(<ExtraReviewsSettings />)).toEqual(['Extra Reviews']);
  });

  // How every site's reviews are read, said once at the top whichever sites are on
  // (so turning one on moves nothing), rather than under each: with none, each site alone and all on
  const sites = [
    'game.extraReviews.showXboxAchievementsReviews',
    'game.extraReviews.showPlaystationTrophiesReviews',
    'game.extraReviews.showGamertagNationReviews'
  ];
  test.each([{ on: [] }, ...sites.map((site) => ({ on: [site] })), { on: sites }])(
    'should say once, at the top, how they are read, whichever are on ($on)',
    ({ on }: { on: string[] }) => {
      setSettings(Object.fromEntries(sites.map((key) => [key, on.includes(key)])));
      const content = find('.t-settings', mountInPage(<ExtraReviewsSettings />).container);
      const notes = [...content.querySelectorAll(`.${SettingsStyles.settingsNote}`)];

      expect(notes.map((note) => [note === content.firstElementChild, note.textContent])).toEqual([
        [true, "Reviews are read from the game's review page, in a background tab that closes itself."]
      ]);
      expect(content.querySelectorAll(`.${SettingsStyles.checkbox} p`)).toHaveLength(0);
    }
  );
});
