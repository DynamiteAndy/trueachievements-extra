import type { ComponentChildren, ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites } from '../../../../extra-guides/guide-sites';
import guideStyles from '../../../../extra-guides/styles';
import styles from '../../styles';

import { GamertagNationIcon } from './GamertagNationIcon';

type Props = ComponentProps<typeof GamertagNationIcon>;

const { guide } = guideSites.find(({ id }) => id === 'gamertag-nation') ?? guideSites[0];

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
      <GamertagNationIcon {...props} />
      <a rel="nofollow">{guide.name}</a>
      <div class="info">{guide.info}</div>
    </div>
  </li>
);

const meta = {
  title: 'Game/Shared/Icons/GamertagNationIcon',
  component: GamertagNationIcon,
  render: (props: Props) => (
    <Solutions>
      <Author {...props} />
    </Solutions>
  ),
  args: { class: styles.gamertagNationIcon }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
