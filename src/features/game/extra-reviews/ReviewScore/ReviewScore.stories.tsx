import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Verdict from '../ReviewVerdict/ReviewVerdict.stories';

// The ring shows only in a site's verdict, so its stories are ReviewVerdict's (its render and review page control),
// each on a review page whose rings differ
const meta = {
  ...Verdict,
  title: 'Game/Extra Reviews/ReviewScore'
} satisfies Meta<typeof Verdict.args>;

export default meta;

type Story = StoryObj<typeof meta>;

// The staff's score and the community's, each named
export const StaffAndCommunity: Story = {};

// The staff's score alone
export const StaffOnly: Story = { args: { page: 'playstationTrophiesOldReview' } };

// The players' average, out of 5: a longer score, in a smaller size where it would touch the ring
export const PlayersAverage: Story = { args: { page: 'gamertagNationGtaVi' } };
