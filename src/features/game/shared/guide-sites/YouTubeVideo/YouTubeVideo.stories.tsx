import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import styles from '../../../extra-guides/styles';
import sharedStyles from '../styles';

import { YouTubeVideo } from './YouTubeVideo';

type Props = ComponentProps<typeof YouTubeVideo>;

// In an imported guide's copied body among the achievement's solutions, where CopiedBody swaps the guide's video
// placeholder for it
const meta = {
  title: 'Game/Shared/YouTubeVideo',
  component: YouTubeVideo,
  render: (props: Props) => (
    <div class="main middle">
      <main>
        <ul class="posts">
          <li>
            <div class={`gamer ${styles.achievementGuideSolution}`} />
            <article>
              <div class={`body ${sharedStyles.copiedBody}`}>
                <p>
                  <YouTubeVideo {...props} />
                </p>
              </div>
            </article>
          </li>
        </ul>
      </main>
    </div>
  ),
  // A video id the guide page specs read from a guide (no captured guide page kept its videos)
  args: { id: 'o0Qif-aGLIM' }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Its thumbnail, through the site's image proxy, with YouTube's play button
export const Thumbnail: Story = {};

// Clicked: the player in its place
export const Playing: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Play video' }));
  }
};

// Started from the keyboard: the focus moves on to the player
export const PlayingFromKeyboard: Story = {
  play: async ({ userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
  }
};
