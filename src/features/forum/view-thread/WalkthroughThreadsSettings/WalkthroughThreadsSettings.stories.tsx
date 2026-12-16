import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { WalkthroughThreadsSettings } from './WalkthroughThreadsSettings';

const { showOwnerProgress } = settings.forum.viewThread;

// The story's own arg: the setting, set from its control and put back after the story
interface Args {
  expanded: boolean;
  showOwnerProgress: boolean;
}

const fromArgs = settingArgs({ showOwnerProgress: showOwnerProgress });

// In the settings menu's Forums tab. Expanded opens or closes its group, by clicking the header as a user would
const meta = {
  title: 'Forum/View Thread/WalkthroughThreadsSettings',
  component: WalkthroughThreadsSettings,
  args: { expanded: true, showOwnerProgress: false },
  decorators: [settingsTab('forums'), fromArgs.decorator, expandedArg],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};
