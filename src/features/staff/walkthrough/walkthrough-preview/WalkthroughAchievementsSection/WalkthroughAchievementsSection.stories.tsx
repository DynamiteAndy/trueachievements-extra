import { blud, type CapturedWalkthrough, markStaffPage, readCapturedPreview, xboxApps } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import type { AsideContentPreviewAchievement } from '../aside-content';

import { WalkthroughAchievementsSection } from './WalkthroughAchievementsSection';

// The walkthrough's achievements as the feature reads them from its captured pages
const achievementsOf = (walkthrough: CapturedWalkthrough) => async () => ({
  achievements: (await readCapturedPreview(walkthrough)).achievements
});

interface Args {
  // A walkthrough that lists none of the game's achievements yet
  empty: boolean;
}

// Last in the preview's side column, as WalkthroughPreviewAside shows it
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughAchievementsSection',
  beforeEach: markStaffPage,
  render: ({ empty }: Args, { loaded }) => (
    <div class="main middle">
      <main />
      <aside>
        <WalkthroughAchievementsSection
          achievements={empty ? [] : ((loaded.achievements as AsideContentPreviewAchievement[] | undefined) ?? [])}
        />
      </aside>
    </div>
  ),
  args: { empty: false },
  argTypes: { empty: { control: 'boolean' } }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// #BLUD's: the game's achievements its manage page lists, in page order, their icons from the achievements page.
// Control (both stories): `empty`, a walkthrough that lists none of the game's achievements yet
export const InProgress: Story = { loaders: [achievementsOf(blud)] };

// Xbox Apps That Don't Need A WT's: as its public page lists them, with their own images
export const Published: Story = { loaders: [achievementsOf(xboxApps)] };
