import { settings } from '@ta-x-storage';
import { choice, settingsOn, siteMarkup, whatsDone } from '@ta-x-storybook';
import achievementPage from '@ta-x-test-views/achievement-page/did-everybody-see-that.html?raw';
import addGuidePage from '@ta-x-test-views/add-guide-page/did-everybody-see-that.html?raw';
import replyPage from '@ta-x-test-views/forum-add-post/gta-vi-reply.html?raw';
import newThreadPage from '@ta-x-test-views/forum-add-post/new-thread.html?raw';
import threadPage from '@ta-x-test-views/forum-thread/gta-vi-walkthrough-not-published.html?raw';
import newsPage from '@ta-x-test-views/news-article/gta-6-cloud-gaming-quick-reply.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startEmojis from '..';
import { skinTones } from '../skin-tones';
import styles from '../styles';

// A page of each kind the picker goes on (bar private messages), its box where the site puts it: the Grand Theft Auto VI
// walkthrough thread's quick reply, the full reply page and the new thread page, the quick reply under a news article's
// comments, and for LEGO Pirates' Did everybody see that?, its comment box, whose smiley button has no panel (the picker
// takes its place all the same), and its Add Guide page, whose toolbar has the most buttons
const sitePages = {
  thread: threadPage,
  reply: replyPage,
  newThread: newThreadPage,
  news: newsPage,
  achievement: achievementPage,
  addGuide: addGuidePage
};

// What's shown once the picker's there. Each runs again when a control changes, which remounts the story, so these are
// an arg rather than a play function
const tabs = {
  closed: 'Nothing: the panel closed',
  smileys: "The picker's button clicked: open on the site's smileys",
  controller: 'The Controller tab chosen',
  emojiGroup: 'The first emoji group chosen (its items built when it first opens)',
  people: 'The People & Body tab chosen, whose emojis come in skin tones'
} as const;

// The skin tones ticked under the setting, by their modifiers
const ticks = {
  yellow: [''],
  light: ['\u{1F3FB}'],
  both: ['', '\u{1F3FB}'],
  all: skinTones.map(({ modifier }) => modifier),
  none: []
};

interface StoryArgs {
  page: keyof typeof sitePages;
  tab: keyof typeof tabs;
  tones: keyof typeof ticks;
}

type Toggle = (button: HTMLElement) => void;
const siteWindow = window as Window & { DropdownButtonPanel_Toggle?: Toggle };

// The trigger opens the panel through the site's own DropdownButtonPanel_Toggle, which needs the site's jQuery. There's
// none here, so the story gives the page one that does what the site's does, without the slide: shows the panel below
// the trigger (closing any other) or hides it. Returns what puts the page's own back
const giveToggle = (): (() => void) => {
  const own = siteWindow.DropdownButtonPanel_Toggle;
  siteWindow.DropdownButtonPanel_Toggle = (button) => {
    const panel = button.parentElement?.querySelector<HTMLElement>(':scope > div');
    if (!panel) {
      return;
    }
    if (panel.style.display !== 'none') {
      panel.style.display = 'none';
      return;
    }
    for (const other of document.querySelectorAll<HTMLElement>('.dropdownbuttonpanel')) {
      other.style.display = 'none';
    }
    Object.assign(panel.style, {
      display: 'block',
      position: 'absolute',
      top: `${button.offsetTop + button.offsetHeight + 11}px`,
      left: `${button.offsetLeft + 2}px`
    });
  };

  return () => {
    siteWindow.DropdownButtonPanel_Toggle = own;
  };
};

// The picker mounts a moment after the feature starts, so it's waited for; not once the story's gone
const open = async (tab: StoryArgs['tab'], stopped: () => boolean) => {
  if (tab === 'closed') {
    return;
  }

  const trigger = () => document.querySelector<HTMLElement>(`.${styles.jsEmojis} > a`);
  for (let tries = 0; tries < 100 && !trigger() && !stopped(); tries++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  const button = trigger();
  const panel = document.querySelector<HTMLElement>(`.${styles.jsEmojiDropdown}`);
  if (stopped() || !button || !panel) {
    return;
  }

  button.click();

  const tabIndex = { smileys: 0, controller: 1, emojiGroup: 2, people: 3 }[tab];
  panel.querySelectorAll<HTMLElement>('[role="tab"]')[tabIndex]?.click();
  // Under a news article's comments, it opens past the page's end
  panel.scrollIntoView({ block: 'nearest' });
};

// The page with the emojis feature started on it, as it starts on every page, scrolled to its box (under a thread's posts
// or an achievement's guides), then the tab opened
const OnPage = ({ page, tab }: Omit<StoryArgs, 'tones'>) => {
  useLayoutEffect(() => {
    let stopped = false;
    const putToggleBack = giveToggle();
    const stop = startEmojis();
    document.querySelector('.adv_editbox')?.scrollIntoView({ block: 'center' });
    void open(tab, () => stopped);

    return () => {
      stopped = true;
      stop();
      putToggleBack();
    };
  }, [page, tab]);

  return <div class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(sitePages[page]) }} />;
};

// The feature mounts the picker and gives its props; the page and what's open come from the controls
const meta = {
  title: 'All Pages/Emojis/EmojiPicker',
  parameters: { sitePage: ({ page }: StoryArgs) => sitePages[page] },
  render: ({ page, tab, tones }: StoryArgs) => {
    const ticked: string[] = ticks[tones];
    skinTones.forEach(({ modifier, setting }) => (setting.value = ticked.includes(modifier)));
    return <OnPage key={`${page}-${tab}`} page={page} tab={tab} />;
  },
  beforeEach: settingsOn(settings.allPages.emojis),
  args: { page: 'thread', tab: 'closed', tones: 'yellow' } as StoryArgs,
  argTypes: {
    page: choice('Page', 'Page', {
      thread: 'A forum thread, in its quick reply',
      reply: 'The full reply page, for a thread',
      newThread: 'The new thread page',
      news: 'A news article, in its quick reply',
      achievement: "An achievement's page, in its comment box",
      addGuide: "An achievement's Add Guide page"
    }),
    tones: choice('Settings', 'More Emojis', {
      yellow: 'Yellow ticked, as it comes',
      light: 'The light skin tone ticked',
      both: 'Yellow and the light skin tone ticked',
      all: 'Every skin tone ticked',
      none: 'No skin tone ticked'
    }),
    tab: choice('State', whatsDone, tabs)
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InAReplyBox: Story = {};
