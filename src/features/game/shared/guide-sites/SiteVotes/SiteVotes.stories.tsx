import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Solution from '../../../extra-guides/GuidePost.stories';

// The votes and comments show in a copied guide's or review's top bar, so their stories are GuidePost's
// (its render and site control). A review's are in ReviewPost's PlayersReviews
const meta = {
  ...Solution,
  title: 'Game/Shared/SiteVotes'
} satisfies Meta<NonNullable<typeof Solution.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// A guide's votes (Gamertag Nation's guides have no comments, so 0, as the site's own solutions show)
export const Votes: Story = {};

// A guide's comments (XboxAchievements: no votes)
export const Comments: Story = { args: { site: 'xboxAchievements' } };
