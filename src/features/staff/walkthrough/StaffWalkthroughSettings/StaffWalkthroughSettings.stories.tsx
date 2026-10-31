import { expandedArg, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { StaffWalkthroughSettings } from './StaffWalkthroughSettings';

interface Args {
  // Every page's group opened, or all closed
  expanded: boolean;
}

// The settings menu's Staff tab, its groups opened or closed from the control
const meta = {
  title: 'Staff/Walkthrough/StaffWalkthroughSettings',
  component: StaffWalkthroughSettings,
  args: { expanded: true },
  decorators: [settingsTab('staff'), expandedArg]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOpen: Story = {};
