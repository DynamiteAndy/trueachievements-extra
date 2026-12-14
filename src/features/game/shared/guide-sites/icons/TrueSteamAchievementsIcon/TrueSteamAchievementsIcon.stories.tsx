import type { ComponentChildren, ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { relatedSites } from '../../../../extra-guides/related-guides';
import { relatedInfo } from '../../../../extra-guides/related-tabs';
import guideStyles from '../../../../extra-guides/styles';
import styles from '../../styles';

import { TrueSteamAchievementsIcon } from './TrueSteamAchievementsIcon';

type Props = ComponentProps<typeof TrueSteamAchievementsIcon>;

const site = relatedSites.find(({ id }) => id === 'truesteamachievements') ?? relatedSites[0];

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
      <TrueSteamAchievementsIcon {...props} />
      <a rel="nofollow">{site.label}</a>
      <div class="info">{relatedInfo(site, 'Grand Theft Auto V Enhanced (PC)')}</div>
    </div>
  </li>
);

const meta = {
  title: 'Game/Shared/Icons/TrueSteamAchievementsIcon',
  component: TrueSteamAchievementsIcon,
  render: (props: Props) => (
    <Solutions>
      <Author {...props} />
    </Solutions>
  ),
  args: { class: styles.trueSteamAchievementsIcon }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
