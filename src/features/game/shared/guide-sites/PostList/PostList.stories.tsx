import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Solutions from '../../../extra-guides/GuideSolutions.stories';

// The list draws nothing of its own: it puts each site's post at the top of the site's list, so its stories are
// GuideSolutions' (its render and controls), each site's guide above the achievement's own solutions
const meta = {
  ...Solutions,
  title: 'Game/Shared/PostList'
} satisfies Meta<NonNullable<typeof Solutions.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// Above the site's own solutions, in the sites' order
export const AboveSiteSolutions: Story = {};

// Taken away again, leaving the site's solutions as they were
export const TakenAway: Story = { args: { imported: false } };
