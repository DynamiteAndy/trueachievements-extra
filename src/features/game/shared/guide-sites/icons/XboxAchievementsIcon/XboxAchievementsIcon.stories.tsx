import type { ComponentChildren, ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites } from '../../../../extra-guides/guide-sites';
import guideStyles from '../../../../extra-guides/styles';
import styles from '../../styles';

import { XboxAchievementsIcon } from './XboxAchievementsIcon';

type Props = ComponentProps<typeof XboxAchievementsIcon>;

const { guide } = guideSites.find(({ id }) => id === 'xbox-achievements') ?? guideSites[0];

// An achievement's solutions list, where the logo shows
const Solutions = ({ children }: { children: ComponentChildren }) => (
  <div class="main middle">
    <main>
      <ul class="posts">{children}</ul>
    </main>
  </div>
);

// A solution's author column, as a guide's post (GuidePost) lays it out: the logo, the site's name and its info
const Author = (props: Props) => (
  <li>
    <div class={`gamer ${guideStyles.achievementGuideSolution}`}>
      <XboxAchievementsIcon {...props} />
      <a rel="nofollow">{guide.name}</a>
      <div class="info">{guide.info}</div>
    </div>
  </li>
);

type StoryArgs = Props & { twice: boolean };

// Twice: two solutions from the site on one page, each logo with its own gradient id
const meta = {
  title: 'Game/Shared/Icons/XboxAchievementsIcon',
  component: XboxAchievementsIcon,
  render: ({ twice, ...props }: StoryArgs) => (
    <Solutions>
      <Author {...props} />
      {twice && <Author {...props} />}
    </Solutions>
  ),
  args: { class: styles.xboxAchievementsIcon, twice: false }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
