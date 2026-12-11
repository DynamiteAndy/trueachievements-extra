import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Solution from '../../../extra-guides/AchievementGuideSolution/AchievementGuideSolution.stories';

// A copied guide's or review's text shows as a solution's or review's body, so its stories are
// AchievementGuideSolution's (its render and controls). A review's is in CopiedReview's StaffReview
const meta = {
  ...Solution,
  title: 'Game/Shared/CopiedBody'
} satisfies Meta<NonNullable<typeof Solution.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// Text with one of the site's button pictures swapped for the Xbox one
export const Text: Story = { args: { site: 'olderGuide' } };

// Pictures (PSNProfiles' screenshots, kept to the post's width and loaded lazily) and a video playing like the site's
export const PicturesAndVideo: Story = { args: { site: 'psnProfiles', withVideo: true } };
