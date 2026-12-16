import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ExtraGuidesSettings } from './ExtraGuidesSettings';

const extraGuides = settings.game.extraGuides;

interface Args {
  expanded: boolean;
  showXboxAchievementGuides: boolean;
  showPlaystationTrophyGuides: boolean;
  showGamertagNationGuides: boolean;
  showPsnProfilesGuides: boolean;
}

const fromArgs = settingArgs({
  showXboxAchievementGuides: extraGuides.showXboxAchievementGuides,
  showPlaystationTrophyGuides: extraGuides.showPlaystationTrophyGuides,
  showGamertagNationGuides: extraGuides.showGamertagNationGuides,
  showPsnProfilesGuides: extraGuides.showPsnProfilesGuides
});

// In the settings menu's Games tab, with the group opened, its sites turned on and off from the controls and put back
// after. The note above them, on how every site's guides are read, shows whichever are on
const meta = {
  title: 'Game/Extra Guides/ExtraGuidesSettings',
  component: ExtraGuidesSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: {
    expanded: true,
    showXboxAchievementGuides: false,
    showPlaystationTrophyGuides: false,
    showGamertagNationGuides: false,
    showPsnProfilesGuides: false
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
