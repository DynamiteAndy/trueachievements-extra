import { settings } from '@ta-x-storage';
import { settingsOn, siteMarkup } from '@ta-x-storybook';
import subCommentBox from '@ta-x-test-views/achievement-page/sub-comment-box.html?raw';
import quickReplyBox from '@ta-x-test-views/forum-thread/quick-reply-box.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startEmojis from '..';
import styles from '../styles';

import { EmojiPicker } from './EmojiPicker';

// A captured reply box in the page's main column, where the site puts its reply and comment boxes, with the emojis
// feature started on it as it starts on every page
const InReplyBox = ({ box }: { box: string }) => {
  useLayoutEffect(() => startEmojis(), []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: siteMarkup(box, 'body') }} />
    </div>
  );
};

const meta = {
  title: 'All Pages/Emojis/EmojiPicker',
  component: EmojiPicker,
  render: (_args, { parameters }) => <InReplyBox box={String(parameters.box ?? quickReplyBox)} />,
  beforeEach: settingsOn(settings.allPages.emojis)
} satisfies Meta;

export default meta;

// The feature mounts it and gives its props, so its stories take no args
type Story = StoryObj;

// The trigger opens the panel through the site's own DropdownButtonPanel_Toggle, which needs the site's jQuery. Without
// it here, the panel is shown as the site's toggle leaves it, below the trigger
const openPanel: Story['play'] = async ({ canvas, userEvent }) => {
  const trigger = await canvas.findByRole('link', { name: 'Insert TaX Emoji' });
  await userEvent.click(trigger);

  const panel = document.querySelector<HTMLElement>(`.${styles.jsEmojiDropdown}`);
  if (panel?.style.display === 'none') {
    Object.assign(panel.style, {
      display: 'block',
      position: 'absolute',
      top: `${trigger.offsetTop + trigger.offsetHeight + 11}px`,
      left: `${trigger.offsetLeft + 2}px`
    });
  }
};

// In a forum thread's quick reply box, in place of the site's smiley and controller buttons
export const Closed: Story = {};

// Open on the site's smileys
export const Open: Story = { play: openPanel };

export const ControllerButtonsTab: Story = {
  play: async (context) => {
    await openPanel(context);
    await context.userEvent.click(context.canvas.getByRole('tab', { name: 'Controller' }));
  }
};

// The first of the emoji groups, whose items are built when it first opens
export const EmojiGroupTab: Story = {
  play: async (context) => {
    await openPanel(context);
    await context.userEvent.click(context.canvas.getAllByRole('tab')[2]);
  }
};

// An achievement's comment box, whose smiley button has no panel: the picker takes its place all the same
export const InCommentBox: Story = { parameters: { box: subCommentBox } };
