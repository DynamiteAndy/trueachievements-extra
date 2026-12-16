import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Copied from '../../../extra-reviews/ReviewPost.stories';

// The pagination shows in a copied review's or guide's top bar when its site has several, so its stories are
// ReviewPost's (its render and controls) on Gamertag Nation's players' reviews of Gears of War, which page as they do
// on the Reviews tab. A guide's is the same component, labelled for guides: GuideSolutions' SeveralGuidesFromOneSite
const meta = {
  ...Copied,
  title: 'Game/Shared/SitePagination',
  args: { ...Copied.args, page: 'gamertagNationGears' }
} satisfies Meta<NonNullable<typeof Copied.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// The first of the players' reviews: no Previous
export const First: Story = {};

// Paged on to the second, by its Next
export const Next: Story = {
  play: async ({ canvas, userEvent }) => {
    // The copy mounts once the page's holder is found, after the first render
    await userEvent.click(await canvas.findByRole('button', { name: 'Next Gamertag Nation review' }));
  }
};

// The last, chosen by its number: no Next
export const Last: Story = {
  play: async ({ canvas, userEvent }) => {
    const numbers = await canvas.findAllByRole('button', { name: /^Gamertag Nation review \d+ of \d+$/ });
    await userEvent.click(numbers[numbers.length - 1]);
  }
};
