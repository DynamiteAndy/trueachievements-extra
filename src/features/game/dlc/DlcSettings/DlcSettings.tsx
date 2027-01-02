import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting, SelectSetting, ToggleGroup } from '@ta-x-ui';

import { defaultStatusOptions } from '../../shared';

// A game's DLC page settings in the settings menu's Games tab. Without the override, DLC uses the
// achievements settings
export const DlcSettings = () => {
  const dlc = settings.game.dlc;

  return (
    <Accordion title="DLC" contentClasses="t-settings">
      <ToggleGroup
        label="Override Achievement Settings"
        setting={dlc.overrideAchievementsPageSettings}
        helperTextWhenUnchecked="Some settings will be inherited from Achievements."
      >
        <CheckboxSetting label="Show Progress As XX/XX" setting={dlc.individualProgress} />

        <CheckboxSetting label="Collapsible Groups" setting={dlc.collapsibleGroups} />

        <CheckboxSetting label="Leaderboard Links" setting={dlc.leaderboardLinks} />

        <ToggleGroup label="Default Status" setting={dlc.defaultStatus}>
          <SelectSetting
            ariaLabel="Default Status value"
            setting={dlc.defaultStatusValue}
            options={defaultStatusOptions}
          />
        </ToggleGroup>
      </ToggleGroup>
    </Accordion>
  );
};
