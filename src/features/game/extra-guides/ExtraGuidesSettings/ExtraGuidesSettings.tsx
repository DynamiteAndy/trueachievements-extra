import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting, SettingsNote } from '@ta-x-ui';

// The guide sites' settings in the settings menu's Games tab, in their tabs' order (guideTabOrder): their guides show on
// a game's achievements, DLC and achievement pages
export const ExtraGuidesSettings = () => {
  const extraGuides = settings.game.extraGuides;

  return (
    <Accordion title="Extra Guides" contentClasses="t-settings">
      {/* How every site's guides are read, shown whichever are on, so turning one on moves nothing */}
      <SettingsNote>Guides are read from the page you link, in a background tab that closes itself.</SettingsNote>

      <CheckboxSetting
        label="Show Related TrueAchievements.com Guides"
        setting={extraGuides.showRelatedTrueAchievementsGuides}
      />
      <CheckboxSetting label="Show XboxAchievements.com Guides" setting={extraGuides.showXboxAchievementGuides} />
      <CheckboxSetting label="Show GamertagNation.com Guides" setting={extraGuides.showGamertagNationGuides} />
      <CheckboxSetting
        label="Show Related TrueTrophies.com Guides"
        setting={extraGuides.showRelatedTrueTrophiesGuides}
      />
      <CheckboxSetting label="Show PlaystationTrophies.org Guides" setting={extraGuides.showPlaystationTrophyGuides} />
      <CheckboxSetting label="Show PSNProfiles.com Guides" setting={extraGuides.showPsnProfilesGuides} />
      <CheckboxSetting
        label="Show Related TrueSteamAchievements.com Guides"
        setting={extraGuides.showRelatedTrueSteamAchievementsGuides}
      />
    </Accordion>
  );
};
