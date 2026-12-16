import giveawayPage from '@ta-x-test-views/giveaway/entered.html?raw';
import { createPortal } from 'preact';
import { useEffect } from 'preact/hooks';

import type { ComponentChildren } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { arrivalNotice, reloadNotice } from '../../../features/all-pages/settings-menu/reload-notice';
import { showToast, toastMessage } from '../toast-message';

import { Toast, type ToastMessage } from './Toast';

// Long enough to look at it: the story's own wait, not a feature's
const shownForMinutes = 10 * 60 * 1000;

// The giveaway's game, as the giveaway page's form names it
const game = new DOMParser()
  .parseFromString(giveawayPage, 'text/html')
  .querySelector<HTMLAnchorElement>('.competition a');

// The messages features show, by where they show them
const messages = {
  // The settings menu's reload notice, after a setting changed
  'Reload notice': reloadNotice,
  // The same notice for a default filter, which applies on the next visit, and both together
  'Reload and arrival notices': `${reloadNotice} ${arrivalNotice}`,
  // The edit walkthrough page's autosave notifications (their texts are the feature's own, written where it shows them)
  'Autosave successful': 'Autosave successful.',
  'Autosave failed': 'Autosave failed.',
  // The giveaway auto opt-in's toast, linking the game entered: the focus on the link holds it
  'Giveaway entered': (
    <>
      Entered giveaway for <a href={game?.getAttribute('href') ?? ''}>{game?.textContent.trim()}</a>.
    </>
  )
} satisfies Record<string, ComponentChildren>;

interface Args {
  message: keyof typeof messages | 'None';
  type: ToastMessage['type'];
}

// Shows the chosen message while the story shows it (again each time the controls change it), gone again after
const Showing = ({ message, type }: Args) => {
  useEffect(() => {
    if (message !== 'None') {
      showToast({ text: messages[message], type, timeoutMs: shownForMinutes });
    }

    return () => {
      toastMessage.value = null;
    };
  }, [message, type]);

  return createPortal(<Toast />, document.body);
};

// Where the userscript mounts it (toast()): in the page's body, outside the site's themed page, at its bottom right, so
// the page's theme doesn't reach it, as on the site
const meta = {
  title: 'UI/Toast/Toast',
  render: (args: Args) => <Showing {...args} />,
  args: { message: 'Reload notice', type: 'info' },
  argTypes: {
    message: { control: 'select', options: ['None', ...Object.keys(messages)] },
    type: { control: 'inline-radio', options: ['info', 'success', 'warning', 'danger'] }
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// A message and the type it shows as, both from the controls: the reload notice is info, the autosave notices success
// and danger, the giveaway's success; no feature shows a warning (the type is the site's own toast style). None is the
// toast with nothing to show yet
export const Info: Story = { name: 'Message' };

// Left to its own time: it fades out after the default wait, and is gone
export const FadesOut: Story = {
  render: () => createPortal(<Toast />, document.body),
  parameters: { controls: { disable: true } },
  beforeEach: () => {
    showToast({ text: 'Autosave successful.', type: 'success' });

    return () => {
      toastMessage.value = null;
    };
  }
};
