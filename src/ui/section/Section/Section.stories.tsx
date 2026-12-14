import { blud, markStaffPage, readCapturedPreview, siteMarkup } from '@ta-x-storybook';
import walkthroughPreview from '@ta-x-test-views/staff-walkthrough-preview/in-progress-whole-page.html?raw';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import {
  type WalkthroughPreview,
  WalkthroughPreviewAside
} from '../../../features/staff/walkthrough/walkthrough-preview/WalkthroughPreviewAside';

type Props = ComponentProps<typeof WalkthroughPreviewAside>;

// The side column a walkthrough preview gets (WalkthroughPreviewAside), beside the preview's main column: each part
// of it is a Section, in the site's purple
const meta = {
  title: 'UI/Section/Section',
  beforeEach: markStaffPage,
  render: (props: Props, { loaded }) => (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: siteMarkup(walkthroughPreview, 'main') }} />
      <aside>
        <WalkthroughPreviewAside {...props} walkthrough={loaded.walkthrough as WalkthroughPreview | undefined} />
      </aside>
    </div>
  ),
  args: { status: 'loaded', onSave: fn(async () => undefined) },
  argTypes: { status: { control: 'inline-radio', options: ['loaded', 'ask', 'loading'] } },
  // Read whatever the status, so the control can switch to the loaded sections
  loaders: [async () => ({ walkthrough: await readCapturedPreview(blud) })]
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Its status from the controls: loaded is the walkthrough's own sections (its thanks and its achievements); ask and
// loading the Walkthrough Information section, asking for the walkthrough or finding it
export const WalkthroughSections: Story = {};
