import { settings } from '@ta-x-storage';
import { markStaffPage, settingArgs, siteMarkup } from '@ta-x-storybook';
import imageViewer from '@ta-x-test-views/staff-edit-walkthrough-page/image-viewer.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { expect, waitFor } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { improveImageSelector } from '../improved-image-selector';
import styles from '../styles';

const { improvedImageSelector } = settings.staff.walkthrough.editWalkthroughPage;
const fromArgs = settingArgs({ on: improvedImageSelector });

interface SitePageProps {
  // The captured page's markup
  html: string;
  // What the page's script does to it once it's in the canvas; returns the stop
  start: (page: HTMLElement) => () => void;
}

// The captured page in the canvas, with the feature started on it and stopped when the story goes
const SitePage = ({ html, start }: SitePageProps) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!page.current) {
      return undefined;
    }

    page.current.replaceChildren(document.createRange().createContextualFragment(html));
    return start(page.current);
  }, [html, start]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

// The site's selector as the editor's Add Image button opens it (with the id it was written with), then the feature
// started as the edit page starts it
const opened =
  (id = 'oWalkthroughImageViewer') =>
  (page: HTMLElement) => {
    const imageContainer = page.querySelector<HTMLElement>('.imageviewerholder');
    if (imageContainer) {
      imageContainer.id = id;
      imageContainer.style.display = 'block';
    }

    return improveImageSelector();
  };

// The two ids the site writes the selector with: its own, and with a leading space (corrected, so our styles apply)
const openedAsWritten = opened();
const openedMistyped = opened(' oWalkthroughImageViewer');
const html = siteMarkup(imageViewer, 'body');

interface Args {
  // The setting: off shows the site's own selector, to compare
  on: boolean;
  // The selector's id written with a leading space, as the site sometimes writes it
  mistypedId: boolean;
}

// The captured edit page's image selector, on the staff pages' body class, with the setting set from its control (the
// page started again when it changes, as the feature reads it once) and put back after the story
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/ImprovedImageSelector',
  render: ({ on, mistypedId }) => (
    <SitePage key={String(on)} html={html} start={mistypedId ? openedMistyped : openedAsWritten} />
  ),
  args: { on: true, mistypedId: false },
  decorators: [fromArgs.decorator],
  beforeEach: [markStaffPage, fromArgs.beforeEach]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// A header holding the walkthrough's name and Add images link, and each image's name under it
export const Open: Story = {};

// The feature mounts once it has found the selector's parts, after the story renders: its header shows it's listening
const improved = (canvasElement: HTMLElement): Promise<void> =>
  waitFor(() => expect(canvasElement.querySelector(`.${styles.improvedImageSelectorContainer}`)).not.toBeNull());

// A click outside the selector closes it (the canvas around it: nothing there has a role to find it by)
export const ClosedByClickOutside: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await improved(canvasElement);
    await userEvent.click(canvasElement);
  }
};

// Escape closes it too
export const ClosedByEscape: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await improved(canvasElement);
    await userEvent.keyboard('{Escape}');
  }
};
