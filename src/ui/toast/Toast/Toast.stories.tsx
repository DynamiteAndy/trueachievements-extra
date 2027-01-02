import { settings } from '@ta-x-storage';
import { choice, toggle, withSettings } from '@ta-x-storybook';
import gameCollectionPage from '@ta-x-test-views/gamer-game-collection/story-games-multi-edit.html?raw';
import giveawayPage from '@ta-x-test-views/giveaway/active-honeycomb.html?raw';
import { createPortal } from 'preact';
import { useEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { blockedToast } from '../../../features/all-pages/fallbacks/blocked-toast';
import { enteredToast } from '../../../features/all-pages/giveaway-auto-opt-in/entered-toast';
import { arrivalNotice, reloadNotice } from '../../../features/all-pages/settings-menu/reload-notice';
import { removedText, removingText } from '../../../features/gamer/game-collection/RemoveGames/removal-texts';
import { autosaveToast } from '../../../features/staff/walkthrough/edit-walkthrough-page/auto-save-notification';
import { showToast, toastMessage } from '../toast-message';

import { Toast, type ToastMessage } from './Toast';

// Long enough to look at it: the story's own wait, not a feature's
const shownForMinutes = 10 * 60 * 1000;

// The giveaway's game, as the giveaway page's form names it
const game = new DOMParser()
  .parseFromString(giveawayPage, 'text/html')
  .querySelector<HTMLAnchorElement>('.competition a');

// The page the sale article's wishlist highlights ask for
const blockedUrl = 'https://www.trueachievements.com/gamer/Gamertag/wishlist?sale=1';

// The messages features show, by where they show them, each made as it's shown: the blocked page's reads its setting
const messages = {
  // The settings menu's reload notice, after a setting changed
  'Reload notice': () => ({ text: reloadNotice, type: 'info' }),
  // The same notice for a default filter, which applies on the next visit, and both together
  'Reload and arrival notices': () => ({ text: `${reloadNotice} ${arrivalNotice}`, type: 'info' }),
  // The edit walkthrough page's autosave notifications
  'Autosave successful': () => autosaveToast(true),
  'Autosave failed': () => autosaveToast(false),
  // The giveaway auto opt-in's toast, linking the game entered: the focus on the link holds it
  'Giveaway entered': () =>
    enteredToast(game && { href: game.getAttribute('href') ?? '', title: game.textContent.trim() }),
  // The game collection's Remove from collection (the games are the list fixture's): part way, with the site's loader
  // bar along the bottom showing how far along it is, then the end of a run
  'Removing games': () => ({ text: removingText('Pocket Clothier', 2, 2), type: 'info', progress: 0.5 }),
  'Games removed': () => ({
    text: removedText({ total: 2, failed: [], skipped: { started: 1, unknown: 0 } }),
    type: 'success'
  }),
  'Games partly removed': () => ({
    text: removedText({ total: 2, failed: ['Pocket Clothier'], skipped: { started: 0, unknown: 0 } }),
    type: 'warning'
  }),
  // A page Cloudflare's check kept from a feature, linked by its address: with the background tab setting off it points
  // to the setting; with it on and no tab tried (a request a tab can't make) it doesn't; with a tab tried it says the
  // tab failed too
  'Page blocked, setting off': () => blockedToast({ url: blockedUrl, triedTab: false }),
  'Page blocked, setting on': () => blockedToast({ url: blockedUrl, triedTab: false }),
  'Page blocked, tab tried': () => blockedToast({ url: blockedUrl, triedTab: true })
} satisfies Record<string, () => ToastMessage>;

const { backgroundTab } = settings.allPages.fallbacks;

interface Args {
  message: keyof typeof messages;
  fadesOut: boolean;
}

// Shows the chosen message while the story shows it, gone again after. From an effect, not beforeEach: switching
// stories runs the next story's beforeEach before the last one's cleanup, which would clear the message just shown
const Showing = ({ message, fadesOut }: Args) => {
  useEffect(() => {
    backgroundTab.value = message !== 'Page blocked, setting off';
    const shown: ToastMessage = messages[message]();
    showToast(fadesOut ? shown : { ...shown, timeoutMs: shownForMinutes });

    return () => {
      toastMessage.value = null;
    };
  }, [message, fadesOut]);

  return createPortal(<Toast />, document.body);
};

// Where the userscript mounts it (toast()): in the page's body, outside the site's themed page, at its bottom right, so
// the page's theme doesn't reach it, as on the site. Fades out leaves it to its own time: it goes after its wait
const meta = {
  title: 'UI/Toast/Toast',
  // A page captured with a toast showing, so its CSS has the site's toast styles
  parameters: { sitePage: gameCollectionPage },
  render: (args: Args) => <Showing {...args} />,
  args: { message: 'Reload notice', fadesOut: false },
  argTypes: {
    message: choice('Page', 'Message', Object.keys(messages)),
    fadesOut: toggle('State', 'Left to fade out on its own')
  },
  beforeEach: withSettings([backgroundTab, false])
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryMessage: Story = {};
