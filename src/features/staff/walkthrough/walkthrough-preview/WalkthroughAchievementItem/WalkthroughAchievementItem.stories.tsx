import { blud, type CapturedWalkthrough, markStaffPage, readCapturedPreview, xboxApps } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import type { AsideContentPreviewAchievement } from '../aside-content';

import { WalkthroughAchievementItem } from './WalkthroughAchievementItem';

// The walkthrough's first achievement as the feature reads it from its captured pages
const firstAchievementOf = (walkthrough: CapturedWalkthrough) => async () => {
  const [first] = (await readCapturedPreview(walkthrough)).achievements;

  return { achievement: first };
};

interface Args {
  // Off: its icon not found on the achievements page, so the feature gives it its placeholder image
  icon: boolean;
  // Off: on none of the walkthrough's pages yet, so not linked
  linked: boolean;
}

// The achievement read, changed as the args say
const asArgsSay = (achievement: AsideContentPreviewAchievement, { icon, linked }: Args) => {
  const { icon: _icon, ...withoutIcon } = achievement;
  const shown = icon ? achievement : withoutIcon;

  return linked ? shown : { ...shown, page: undefined, href: null };
};

// In the Walkthrough Achievements section's list (WalkthroughAchievementsSection), its section's header left out (that
// section's story shows it)
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughAchievementItem',
  beforeEach: markStaffPage,
  render: (args: Args, { loaded }) => {
    const read = loaded.achievement as AsideContentPreviewAchievement | undefined;
    const achievement = read && asArgsSay(read, args);

    return (
      <div class="main middle">
        <main />
        <aside>
          <section class="green walkthrough-right">
            <article>
              <ul class="il">{achievement && <WalkthroughAchievementItem achievement={achievement} />}</ul>
            </article>
          </section>
        </aside>
      </div>
    );
  },
  args: { icon: true, linked: true },
  argTypes: { icon: { control: 'boolean' }, linked: { control: 'boolean' } }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// An in-progress walkthrough's (#BLUD): its icon drawn from the achievements page's sprite sheet, linking to its page.
// Controls (both stories): `icon` off gives the placeholder image; `linked` off, on none of the walkthrough's pages yet
export const SpriteIcon: Story = { loaders: [firstAchievementOf(blud)] };

// A published walkthrough's: its own image, linking to it on the public page
export const Image: Story = { loaders: [firstAchievementOf(xboxApps)] };
