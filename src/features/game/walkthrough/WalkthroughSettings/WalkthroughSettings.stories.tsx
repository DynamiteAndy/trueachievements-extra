import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { WalkthroughSettings } from './WalkthroughSettings';

const walkthrough = settings.game.walkthrough;

interface Args {
  expanded: boolean;
  hoverableParagraphs: boolean;
}

const fromArgs = settingArgs({ hoverableParagraphs: walkthrough.hoverableParagraphs });

// In the settings menu's Games tab, with the group opened, its setting set from the control and put back after.
// On, it says what hovering does
const meta = {
  title: 'Game/Walkthrough/WalkthroughSettings',
  component: WalkthroughSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: { expanded: true, hoverableParagraphs: false },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};
