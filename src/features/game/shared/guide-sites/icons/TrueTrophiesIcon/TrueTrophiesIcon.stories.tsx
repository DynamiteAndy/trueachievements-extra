import type { ComponentChildren, ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { relatedSites } from '../../../../extra-guides/related-guides';
import { relatedInfo } from '../../../../extra-guides/related-tabs';
import guideStyles from '../../../../extra-guides/styles';
import styles from '../../styles';

import { TrueTrophiesIcon } from './TrueTrophiesIcon';

type Props = ComponentProps<typeof TrueTrophiesIcon>;

const site = relatedSites.find(({ id }) => id === 'truetrophies') ?? relatedSites[0];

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
      <TrueTrophiesIcon {...props} />
      <a rel="nofollow">{site.label}</a>
      <div class="info">{relatedInfo(site, 'Grand Theft Auto V (PS4)')}</div>
    </div>
  </li>
);

type StoryArgs = Props & { twice: boolean };

// Twice: two solutions from the site on one page, each logo with its own gradient id
const meta = {
  title: 'Game/Shared/Icons/TrueTrophiesIcon',
  component: TrueTrophiesIcon,
  render: ({ twice, ...props }: StoryArgs) => (
    <Solutions>
      <Author {...props} />
      {twice && <Author {...props} />}
    </Solutions>
  ),
  args: { class: styles.trueTrophiesIcon, twice: false }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnASolution: Story = {};
