import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting } from '@ta-x-ui';

// A gamer's Achievements page's settings in the settings menu's Gamer tab
export const GamerAchievementsSettings = () => (
  <Accordion title="Achievements" contentClasses="t-settings">
    <CheckboxSetting label="Add Group By Game Button" setting={settings.gamer.achievements.addGroupByGameButton} />
  </Accordion>
);
