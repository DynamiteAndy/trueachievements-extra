import { blud, markStaffPage, readCapturedPreview, siteMarkup, xboxApps } from '@ta-x-storybook';
import pagePreview from '@ta-x-test-views/staff-walkthrough-page-preview/in-progress.html?raw';
import walkthroughPreview from '@ta-x-test-views/staff-walkthrough-preview/in-progress-whole-page.html?raw';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { type WalkthroughPreview, WalkthroughPreviewAside } from './WalkthroughPreviewAside';

type Props = ComponentProps<typeof WalkthroughPreviewAside>;

// In the preview's side column (populate-aside-content mounts it in the aside), beside the walkthrough preview's main
// column, or a page preview's for the stories on one
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughPreviewAside',
  component: WalkthroughPreviewAside,
  beforeEach: markStaffPage,
  parameters: { main: siteMarkup(walkthroughPreview, 'main') },
  render: (props: Props, { loaded, parameters }) => (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: String(parameters.main) }} />
      <aside>
        <WalkthroughPreviewAside
          {...props}
          walkthrough={(loaded.walkthrough as WalkthroughPreview | undefined) ?? props.walkthrough}
        />
      </aside>
    </div>
  ),
  args: { onSave: fn(async () => undefined) }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// The walkthrough isn't known (a page preview whose walkthrough wasn't remembered). Controls: `status` loading shows
// the loader; `notFound` asks again after an id typed in wasn't found
export const Asking: Story = {
  args: { status: 'ask', notFound: false },
  argTypes: { status: { control: 'inline-radio', options: ['loading', 'ask'] } }
};

// The walkthrough's own preview: its thanks and achievements
export const InProgressWalkthrough: Story = {
  args: { status: 'loaded' },
  loaders: [async () => ({ walkthrough: await readCapturedPreview(blud) })]
};

// A page's preview (page 3, Intro): the walkthrough's pages above, this one not a link
export const InProgressPage: Story = {
  args: { status: 'loaded' },
  parameters: { main: siteMarkup(pagePreview, 'main') },
  loaders: [async () => ({ walkthrough: await readCapturedPreview(blud, '26660') })]
};

// A published walkthrough's page preview (page 2, Microsoft Store): its thanks and achievements from its public page
export const PublishedPage: Story = {
  args: { status: 'loaded' },
  parameters: { main: '' },
  loaders: [async () => ({ walkthrough: await readCapturedPreview(xboxApps, '7876') })]
};
