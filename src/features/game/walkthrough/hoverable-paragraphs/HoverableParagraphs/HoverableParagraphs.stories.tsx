import { settings } from '@ta-x-storage';
import { settingArgs, settingToggle, siteMarkup } from '@ta-x-storybook';
import walkthroughPage from '@ta-x-test-views/game-walkthrough/gears-of-war-page-1.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import hoverableParagraphs from '..';

const fromArgs = settingArgs({ on: settings.game.walkthrough.hoverableParagraphs });

const markup = siteMarkup(walkthroughPage, 'main');

// A captured walkthrough page as the site lays it out, with the feature started on it the way the page's entry starts
// it (while the setting is on), and stopped after
const WalkthroughPage = () => {
  useLayoutEffect(hoverableParagraphs, []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: markup }} />
    </div>
  );
};

interface Args {
  on: boolean;
}

// The controller renders nothing and takes the page's elements from its feature, so the stories start the feature
// rather than render it. The setting comes from the control: off, the site's own text, unmarked; on, the paragraph
// under the mouse turns bold (a real hover, which a story's play can't make)
const meta = {
  title: 'Game/Walkthrough/HoverableParagraphs',
  parameters: { sitePage: walkthroughPage },
  args: { on: true },
  argTypes: {
    on: settingToggle('Highlight Progress On Hover')
  },
  decorators: [fromArgs.decorator],
  beforeEach: fromArgs.beforeEach,
  render: () => <WalkthroughPage />
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAWalkthroughPage: Story = {};
