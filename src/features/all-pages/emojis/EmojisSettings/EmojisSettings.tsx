import { settings } from '@ta-x-storage';
import { ToggleGroup } from '@ta-x-ui';

import { SkinTones } from '../SkinTones';

// The emoji picker's settings in the settings menu
export const EmojisSettings = () => (
  <ToggleGroup label="More Emojis" setting={settings.allPages.emojis}>
    <SkinTones />
  </ToggleGroup>
);
