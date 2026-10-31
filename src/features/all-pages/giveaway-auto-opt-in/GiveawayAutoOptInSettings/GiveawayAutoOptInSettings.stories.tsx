import { settings } from '@ta-x-storage';
import { settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GiveawayAutoOptInSettings } from './GiveawayAutoOptInSettings';

const { giveawayAutoOptIn } = settings.allPages;

// The story's own arg: the setting, set from its control and put back after the story
interface Args {
  on: boolean;
}

const fromArgs = settingArgs({ on: giveawayAutoOptIn });

// The General tab's last row
const meta = {
  title: 'All Pages/Giveaway Auto Opt In/GiveawayAutoOptInSettings',
  component: GiveawayAutoOptInSettings,
  args: { on: false },
  decorators: [settingsTab('general'), fromArgs.decorator],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};
