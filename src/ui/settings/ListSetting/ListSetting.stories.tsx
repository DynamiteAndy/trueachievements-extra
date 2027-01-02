import { settings } from '@ta-x-storage';
import { choice, SettingsTab, whatsDone, withSettings } from '@ta-x-storybook';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ForumSettings } from '../../../features/forum/ForumSettings';

const { threadFilter, threadFilterKeywords } = settings.forum;

const keywords = { three: ['xbox', 'free', 'giveaway'], none: [] };

const actions = {
  nothing: 'Nothing',
  typed: 'A keyword typed, not added yet',
  added: 'A keyword typed and added: it joins the list, and the field empties',
  addedTwice: "xbox typed and added again: it isn't added twice",
  removed: "The first keyword's Remove clicked (where there is one): it goes, and the next one's Remove takes the focus"
} as const;

interface Args {
  keywords: keyof typeof keywords;
  action: keyof typeof actions;
}

// Types into the field as the reader does, and adds what's typed with its button
const type = (menu: HTMLElement, text: string): void => {
  const field = menu.querySelector<HTMLInputElement>('.frm-lst input[type="text"]');
  if (field) {
    field.value = text;
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }
};
const add = (menu: HTMLElement): void => {
  // Once what was typed is drawn
  setTimeout(() => menu.querySelector<HTMLElement>('.frm-lst input[type="submit"]')?.click());
};

const act = (menu: HTMLElement, action: Args['action']): void => {
  if (action === 'typed') {
    type(menu, 'achievement');
  } else if (action === 'added') {
    type(menu, 'achievement');
    add(menu);
  } else if (action === 'addedTwice') {
    type(menu, 'xbox');
    add(menu);
  } else if (action === 'removed') {
    menu.querySelector<HTMLElement>('.item-list a[role="button"]')?.click();
  }
};

const Menu = ({ action }: Pick<Args, 'action'>) => {
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (menu.current) {
      act(menu.current, action);
    }
  }, [action]);

  return (
    <div ref={menu}>
      <SettingsTab tab="forums">
        <ForumSettings />
      </SettingsTab>
    </div>
  );
};

// The forums' thread filter keywords in the settings menu's Forums tab (ForumSettings), under their Hide Threads By
// Keyword toggle: set from the control as the story renders and put back after it. The field and each keyword's Remove
// work as in the menu
const meta = {
  title: 'UI/Settings/ListSetting',
  render: (args) => {
    threadFilterKeywords.value = keywords[args.keywords];

    return <Menu key={`${args.keywords} ${args.action}`} action={args.action} />;
  },
  args: { keywords: 'three', action: 'nothing' },
  argTypes: {
    keywords: choice('Settings', 'Keywords', { three: 'xbox, free and giveaway', none: 'None yet' }),
    action: choice('State', whatsDone, actions)
  },
  beforeEach: withSettings(
    [threadFilter, true],
    [threadFilterKeywords, []],
    [settings.forum.myThreads.overrideForumThreadFilter, false]
  )
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSettingsMenu: Story = {};
