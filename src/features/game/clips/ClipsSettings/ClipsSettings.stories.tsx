import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ClipsSettings } from './ClipsSettings';

const clips = settings.game.clips;

interface Args {
  expanded: boolean;
  defaultStatus: boolean;
}

const fromArgs = settingArgs({ defaultStatus: clips.defaultStatus });

// In the settings menu's Games tab, with the group opened, its setting set from the control and put back after.
// Default Filters on shows the filters to apply under it, with the reload it takes
const meta = {
  title: 'Game/Clips/ClipsSettings',
  component: ClipsSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: { expanded: true, defaultStatus: false },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DefaultFiltersOff: Story = {};
