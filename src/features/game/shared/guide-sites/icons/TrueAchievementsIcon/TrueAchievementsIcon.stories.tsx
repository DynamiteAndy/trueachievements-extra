import type { ComponentChildren, ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { relatedSites } from '../../../../extra-guides/related-guides';
import { relatedInfo } from '../../../../extra-guides/related-tabs';
import guideStyles from '../../../../extra-guides/styles';
import styles from '../../styles';

import { TrueAchievementsIcon } from './TrueAchievementsIcon';

type Props = ComponentProps<typeof TrueAchievementsIcon>;

const site = relatedSites.find(({ id }) => id === 'trueachievements') ?? relatedSites[0];

// An achievement's solutions list, where the logo shows
const Solutions = ({ children }: { children: ComponentChildren }) => (
  <div class="main middle">
    <main>
      <ul class="posts">{children}</ul>
    </main>
  </div>
);

// A solution's author column, as an imported related guide lays it out: the logo, the site's name and the version
// the guide came from
const Author = (props: Props) => (
  <li>
    <div class={`gamer ${guideStyles.achievementGuideSolution}`}>
      <TrueAchievementsIcon {...props} />
      <a rel="nofollow">{site.label}</a>
      <div class="info">{relatedInfo(site, 'Grand Theft Auto V (Xbox 360)')}</div>
    </div>
  </li>
);

const meta = {
  title: 'Game/Shared/Icons/TrueAchievementsIcon',
  component: TrueAchievementsIcon,
  render: (props: Props) => (
    <Solutions>
      <Author {...props} />
    </Solutions>
  ),
  args: { class: styles.trueAchievementsIcon }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
