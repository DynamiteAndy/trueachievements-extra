import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Verdict from '../ReviewVerdict/ReviewVerdict.stories';

// The bars show only in a site's verdict, so their stories are ReviewVerdict's (its render and review page control)
const meta = {
  ...Verdict,
  title: 'Game/Extra Reviews/ScoreBars'
} satisfies Meta<typeof Verdict.args>;

export default meta;

type Story = StoryObj<typeof meta>;

// A staff review's sub-scores, each name a button for what the review says about it
export const SubScores: Story = {};

// The first sub-score's text opened
export const TextOpened: Story = {
  play: async ({ canvas, userEvent }) => {
    const [first] = canvas.getAllByRole('button', { expanded: false });
    await userEvent.click(first);
  }
};

// A players' ratings breakdown (5 stars…): no text, so plain names
export const RatingsBreakdown: Story = { args: { page: 'gamertagNationGtaVi' } };
