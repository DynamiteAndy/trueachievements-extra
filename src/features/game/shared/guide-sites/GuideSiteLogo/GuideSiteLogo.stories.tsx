import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Solution from '../../../extra-guides/AchievementGuideSolution/AchievementGuideSolution.stories';

// The logo shows beside a site's name on its solutions, so its story is AchievementGuideSolution's (its render and
// controls): switch the site control to see each site's logo. Each logo also has a story of its own, under Icons
const meta = {
  ...Solution,
  title: 'Game/Shared/GuideSiteLogo'
} satisfies Meta<NonNullable<typeof Solution.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
