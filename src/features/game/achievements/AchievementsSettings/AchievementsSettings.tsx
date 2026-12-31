import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting, SelectSetting, ToggleGroup } from '@ta-x-ui';

import { defaultStatusOptions } from '../../shared';

// A game's achievements page settings in the settings menu's Games tab
export const AchievementsSettings = () => {
  const achievements = settings.game.achievements;

  return (
    <Accordion title="Achievements" contentClasses="t-settings">
      <CheckboxSetting label="Show Progress As XX/XX" setting={achievements.individualProgress} />

      <CheckboxSetting label="Collapsible Groups" setting={achievements.collapsibleGroups} />

      <CheckboxSetting label="Leaderboard Links" setting={achievements.leaderboardLinks} />

      <ToggleGroup label="Default Status" setting={achievements.defaultStatus}>
        <SelectSetting
          ariaLabel="Default Status value"
          setting={achievements.defaultStatusValue}
          options={defaultStatusOptions}
        />
      </ToggleGroup>
    </Accordion>
  );
};
