import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Reviews from '../ExtraReviews/ExtraReviews.stories';

// The Official Site Review is drawn only by ExtraReviews, while a review is copied on a Reviews tab whose official
// review is in the main column, so its stories are ExtraReviews' (its page, sites and review tabs) on such a page
const meta = {
  ...Reviews,
  title: 'Game/Extra Reviews/OfficialReview',
  args: { ...Reviews.args, page: 'adventureTime' }
} satisfies Meta<typeof Reviews.args>;

export default meta;

type Story = StoryObj<typeof meta>;

// Adventure Time's older review: its closing paragraph for a summary, no ring, and a link to the full review
export const OlderReview: Story = {};

// STAGE TOUR's newer review: its Summary, its 7 / 10 ring and a link to the full review
export const NewerReview: Story = { args: { page: 'stageTour' } };
