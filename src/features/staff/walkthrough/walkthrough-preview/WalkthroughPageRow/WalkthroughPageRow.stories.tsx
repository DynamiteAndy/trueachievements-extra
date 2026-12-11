import { blud, markStaffPage, readCapturedPreview } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import type { AsideContentPreviewPage } from '../aside-content';

import { WalkthroughPageRow } from './WalkthroughPageRow';

interface Args {
  selected: boolean;
}

// In the page index's table (WalkthroughPagesSection), its section's header left out (that section's story shows it),
// with #BLUD's page 3 (Intro) as the feature reads it from the walkthrough's manage page
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughPageRow',
  beforeEach: markStaffPage,
  loaders: [
    async () => ({
      page: (await readCapturedPreview(blud, '26660')).pages?.pages.find(({ id }) => id === '26660')
    })
  ],
  render: ({ selected }: Args, { loaded }) => {
    const page = loaded.page as AsideContentPreviewPage | undefined;

    return (
      <div class="main middle">
        <main />
        <aside>
          <section class="purple page-index">
            <article>
              <table class="wt-pl">
                <tbody>{page && <WalkthroughPageRow page={page} selected={selected} />}</tbody>
              </table>
            </article>
          </section>
        </aside>
      </div>
    );
  },
  args: { selected: false },
  argTypes: { selected: { control: 'boolean' } }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// Another page than the one previewed: a link to its preview. Control: `selected`, the page being previewed, which
// isn't a link
export const Link: Story = {};
