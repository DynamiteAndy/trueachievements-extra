import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting, SettingsNote } from '@ta-x-ui';

// The guide sites' review settings in the settings menu's Games tab: their reviews show on a game's Reviews tab
export const ExtraReviewsSettings = () => {
  const extraReviews = settings.game.extraReviews;

  return (
    <Accordion title="Extra Reviews" contentClasses="t-settings">
      {/* How every site's reviews are read, shown whichever are on, so turning one on moves nothing */}
      <SettingsNote>Reviews are read from the game's review page, in a background tab that closes itself.</SettingsNote>

      <CheckboxSetting label="Show XboxAchievements.com Reviews" setting={extraReviews.showXboxAchievementsReviews} />
      <CheckboxSetting
        label="Show PlaystationTrophies.org Reviews"
        setting={extraReviews.showPlaystationTrophiesReviews}
      />
      <CheckboxSetting label="Show GamertagNation.com Reviews" setting={extraReviews.showGamertagNationReviews} />
    </Accordion>
  );
};
