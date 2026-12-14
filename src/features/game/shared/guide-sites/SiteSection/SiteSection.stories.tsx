import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Reviews from '../../../extra-reviews/ExtraReviews/ExtraReviews.stories';

// The section is each feature's, given its sites, posts and wording, so its stories are ExtraReviews' (its render and
// controls): every site's review in the main column. Extra Guides' is ImportGuides', every site's guide in the
// achievement's solutions
const meta = {
  ...Reviews,
  title: 'Game/Shared/SiteSection'
} satisfies Meta<NonNullable<typeof Reviews.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// A tab for each site turned on, the first selected, and every site's review at the top of the site's own
export const EverySitesPost: Story = {};

// Another tab selected: its verdict and links in the side column, the main column as it was
export const AnotherTabSelected: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Gamertag Nation' }));
  }
};
