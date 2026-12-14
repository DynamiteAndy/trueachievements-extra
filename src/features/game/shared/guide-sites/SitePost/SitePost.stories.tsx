import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Copied from '../../../extra-reviews/ReviewPost.stories';

// A copied guide or review laid out as one of the site's own posts, so its stories are ReviewPost's (its render and
// controls). A guide's is the same component: GuidePost's
const meta = {
  ...Copied,
  title: 'Game/Shared/SitePost'
} satisfies Meta<NonNullable<typeof Copied.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// A staff review: no votes and no pagination, so no top bar
export const WithoutTopBar: Story = {};

// A player's review: its votes and comments and the site's pagination in its top bar
export const WithTopBar: Story = { args: { page: 'gamertagNationGears' } };
