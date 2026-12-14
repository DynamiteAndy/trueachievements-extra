import type { ComponentChildren, ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites } from '../../../../extra-guides/guide-sites';
import guideStyles from '../../../../extra-guides/styles';
import styles from '../../styles';

import { PlaystationTrophiesIcon } from './PlaystationTrophiesIcon';

type Props = ComponentProps<typeof PlaystationTrophiesIcon>;

const { guide } = guideSites.find(({ id }) => id === 'playstation-trophies') ?? guideSites[0];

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
      <PlaystationTrophiesIcon {...props} />
      <a rel="nofollow">{guide.name}</a>
      <div class="info">{guide.info}</div>
    </div>
  </li>
);

const meta = {
  title: 'Game/Shared/Icons/PlaystationTrophiesIcon',
  component: PlaystationTrophiesIcon,
  render: (props: Props) => (
    <Solutions>
      <Author {...props} />
    </Solutions>
  ),
  args: { class: styles.playstationTrophiesIcon }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
