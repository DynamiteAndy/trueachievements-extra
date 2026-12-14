import { choice, siteMarkup, whatsDone } from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/gears-of-war-won.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { applyCollapsibleGroups } from '../../../features/game/shared';

// Gears of War's achievements page captured for stories (drawn with its CSS, `sitePage`): its main column
const main = siteMarkup(achievementsPage);

// The group whose button the state control clicks: Gears of War's 'Hidden Fronts' map pack
const group = 'Hidden Fronts';

const states = ['open', 'closed', 'reopened'] as const;

interface Args {
  // Open as the site shows the groups, closed, or closed and opened again (the group grows back, then loses its height
  // cap)
  state: (typeof states)[number];
}

// The page with the game's collapsible groups applied, as its achievements page's entry does: each group's rows in an
// accordion content wrapper, and a collapse button first in each group header's options; given back after. Its group's
// button clicked once for closed and twice for reopened. Remounted when the state changes
const AchievementsPage = ({ state }: Args) => {
  const page = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    void applyCollapsibleGroups().then((undo) => {
      if (left) {
        undo?.();
        return;
      }

      stop = undo;
      const button = [...(page.current?.querySelectorAll<HTMLElement>('[role="button"]') ?? [])].find((each) =>
        each.getAttribute('aria-label')?.includes(group)
      );
      const clicks = states.indexOf(state);

      for (let click = 0; click < clicks; click++) {
        button?.click();
      }
    });

    return () => {
      left = true;
      stop?.();
    };
  }, [state]);

  // The site's markup, which Preact leaves as it is once rendered
  return <div ref={page} key={state} class="main middle" dangerouslySetInnerHTML={{ __html: main }} />;
};

// A game's achievements page with DLC groups, from a captured page: its 'Hidden Fronts' group's button, in the state the
// control picks
const meta = {
  title: 'UI/Accordion/CollapseButton',
  args: { state: 'open' },
  argTypes: {
    state: choice('State', whatsDone, {
      open: 'Nothing: the group open, as the site shows it',
      closed: 'The button clicked: closed',
      reopened: 'Clicked twice: closed, then open again'
    })
  },
  parameters: { sitePage: achievementsPage },
  render: (args) => <AchievementsPage {...args} />
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InAGroupHeader: Story = {};
