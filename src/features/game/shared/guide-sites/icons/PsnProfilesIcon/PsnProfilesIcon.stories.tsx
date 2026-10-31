import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Solution from '../../../../extra-guides/AchievementGuideSolution/AchievementGuideSolution.stories';

// The logo shows on a PSNProfiles solution, so its story is AchievementGuideSolution's (its render and controls) on
// PSNProfiles' guide. It has no gradient, so unlike the other sites' logos it needs no story of two on a page
const meta = {
  ...Solution,
  title: 'Game/Shared/Icons/PsnProfilesIcon',
  args: { ...Solution.args, site: 'psnProfiles' }
} satisfies Meta<NonNullable<typeof Solution.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
