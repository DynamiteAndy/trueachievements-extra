import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { WalkthroughPageSettings } from './WalkthroughPageSettings';

const { walkthroughPage } = settings.staff.walkthrough;

const fromArgs = settingArgs({
  stickyPageHistory: walkthroughPage.stickyPageHistory,
  moveButtonsToLeft: walkthroughPage.moveButtonsToLeft,
  walkthroughTeamButton: walkthroughPage.walkthroughTeamButton,
  highlightPageLocked: walkthroughPage.highlightPageLocked
});

// In the settings menu's Staff tab; `expanded` opens or closes the group
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Page/WalkthroughPageSettings',
  decorators: [settingsTab('staff'), expandedArg, fromArgs.decorator],
  beforeEach: fromArgs.beforeEach,
  render: () => <WalkthroughPageSettings />,
  args: {
    stickyPageHistory: false,
    moveButtonsToLeft: false,
    walkthroughTeamButton: false,
    highlightPageLocked: false,
    expanded: true
  }
} satisfies Meta<
  Record<
    'stickyPageHistory' | 'moveButtonsToLeft' | 'walkthroughTeamButton' | 'highlightPageLocked' | 'expanded',
    boolean
  >
>;

export default meta;

type Story = StoryObj<typeof meta>;

// Their defaults, all off. Controls: one per setting, which the panel's toggles follow
export const AllOff: Story = {};
