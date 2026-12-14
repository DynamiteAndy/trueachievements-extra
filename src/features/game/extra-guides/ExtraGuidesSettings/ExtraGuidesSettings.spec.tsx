import { find, getAccordions, getSettings, mountInPage, setSettings } from '@ta-x-test';
import { SettingsStyles } from '@ta-x-ui';

import { ExtraGuidesSettings } from './ExtraGuidesSettings';

describe('game/extra-guides/ExtraGuidesSettings', () => {
  // In the tabs' order: each platform's sister site, then its guide sites
  test('should show a setting per guide site, each saving to its own', () => {
    expect(getSettings(<ExtraGuidesSettings />)).toEqual([
      [
        'ta-x-game-extra-guides-show-related-true-achievements-guides',
        'game.extraGuides.showRelatedTrueAchievementsGuides'
      ],
      ['ta-x-game-extra-guides-show-xbox-achievement-guides', 'game.extraGuides.showXboxAchievementGuides'],
      ['ta-x-game-extra-guides-show-gamertag-nation-guides', 'game.extraGuides.showGamertagNationGuides'],
      ['ta-x-game-extra-guides-show-related-true-trophies-guides', 'game.extraGuides.showRelatedTrueTrophiesGuides'],
      ['ta-x-game-extra-guides-show-playstation-trophy-guides', 'game.extraGuides.showPlaystationTrophyGuides'],
      ['ta-x-game-extra-guides-show-psn-profiles-guides', 'game.extraGuides.showPsnProfilesGuides'],
      [
        'ta-x-game-extra-guides-show-related-true-steam-achievements-guides',
        'game.extraGuides.showRelatedTrueSteamAchievementsGuides'
      ]
    ]);
  });

  test('should put them in an accordion', () => {
    expect(getAccordions(<ExtraGuidesSettings />)).toEqual(['Extra Guides']);
  });

  // How every site's guides are read, said once at the top whichever sites are on
  // (so turning one on moves nothing), rather than under each: with none, each site alone and all on
  const sites = [
    'game.extraGuides.showXboxAchievementGuides',
    'game.extraGuides.showPlaystationTrophyGuides',
    'game.extraGuides.showGamertagNationGuides',
    'game.extraGuides.showPsnProfilesGuides'
  ];
  test.each([{ on: [] }, ...sites.map((site) => ({ on: [site] })), { on: sites }])(
    'should say once, at the top, how they are read, whichever are on ($on)',
    ({ on }: { on: string[] }) => {
      setSettings(Object.fromEntries(sites.map((key) => [key, on.includes(key)])));
      const content = find('.t-settings', mountInPage(<ExtraGuidesSettings />).container);
      const notes = [...content.querySelectorAll(`.${SettingsStyles.settingsNote}`)];

      expect(notes.map((note) => [note === content.firstElementChild, note.textContent])).toEqual([
        [true, 'Guides are read from the page you link, in a background tab that closes itself.']
      ]);
      expect(content.querySelectorAll(`.${SettingsStyles.checkbox} p`)).toHaveLength(0);
    }
  );
});
