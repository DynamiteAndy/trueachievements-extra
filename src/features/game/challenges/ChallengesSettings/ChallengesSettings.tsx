import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting, SelectSetting, type SelectSettingOption, ToggleGroup } from '@ta-x-ui';

// The site's challenge filter radio buttons
const challengeStatusOptions: SelectSettingOption[] = [
  { value: 'rdoAllChallenges', text: 'All' },
  { value: 'rdoWonChallenges', text: 'Won' },
  { value: 'rdoNotWonChallenges', text: 'Not Won' }
];

// A game's challenges page settings in the settings menu's Games tab. Without the override, challenges
// use the achievements settings
export const ChallengesSettings = () => {
  const challenges = settings.game.challenges;

  return (
    <Accordion title="Challenges" contentClasses="t-settings">
      <ToggleGroup
        label="Override Achievement Settings"
        setting={challenges.overrideAchievementsPageSettings}
        helperTextWhenUnchecked="Some settings will be inherited from Achievements."
      >
        <CheckboxSetting label="Show Progress As XX/XX" setting={challenges.individualProgress} />

        <CheckboxSetting label="Leaderboard Links" setting={challenges.leaderboardLinks} />
      </ToggleGroup>

      <ToggleGroup label="Default Status" setting={challenges.defaultStatus}>
        <SelectSetting
          ariaLabel="Default Status value"
          setting={challenges.defaultStatusValue}
          options={challengeStatusOptions}
        />
      </ToggleGroup>
    </Accordion>
  );
};
