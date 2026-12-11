import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting } from '@ta-x-ui';

// The Game Collection page's settings in the settings menu's Gamer tab
export const GameCollectionSettings = () => (
  <Accordion title="Game Collection" contentClasses="t-settings">
    <CheckboxSetting
      label="Remove Multiple Games"
      setting={settings.gamer.gameCollection.removeGames}
      helperTextWhenChecked="In your game collection's Multi game view, Edit values gets Remove from collection for the selected games you haven't started."
    />
  </Accordion>
);
