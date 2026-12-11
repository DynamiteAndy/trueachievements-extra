import { siteMarkup } from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/human-fall-flat-dlc-groups.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { applyCollapsibleGroups } from '../../../features/game/shared';

// The captured page's main column
const main = siteMarkup(achievementsPage, 'body');

// The page with the game's collapsible groups applied, as its achievements page's entry does: each group's rows in an
// accordion content wrapper, and a collapse button first in each group header's options; given back after
const AchievementsPage = () => {
  useLayoutEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    void applyCollapsibleGroups().then((undo) => (left ? undo?.() : (stop = undo)));

    return () => {
      left = true;
      stop?.();
    };
  }, []);

  // The site's markup, which Preact leaves as it is once rendered
  return <div class="main middle" dangerouslySetInnerHTML={{ __html: main }} />;
};

// A game's achievements page with DLC groups, from a captured page: its Aztec group's button
const meta = {
  title: 'UI/Accordion/CollapseButton',
  render: () => <AchievementsPage />
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Open, as the site shows the groups
export const Open: Story = {};

export const Closed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Show or hide Aztec' }));
  }
};

// Closed and opened again: the group grows back, then loses its height cap
export const Reopened: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = await canvas.findByRole('button', { name: 'Show or hide Aztec' });
    await userEvent.click(button);
    await userEvent.click(button);
  }
};
