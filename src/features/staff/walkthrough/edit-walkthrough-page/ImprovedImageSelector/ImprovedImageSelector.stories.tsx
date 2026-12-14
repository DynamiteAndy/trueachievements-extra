import { settings } from '@ta-x-storage';
import { answerFetches, markStaffPage, settingArgs, siteMarkup } from '@ta-x-storybook';
import imageHandler from '@ta-x-test-views/staff-edit-walkthrough-page/image-handler.html?raw';
import area86Viewer from '@ta-x-test-views/staff-edit-walkthrough-page/image-viewer-apostrophe.html?raw';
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
// Area 86's images, one the gamer's own upload, with the Add images link the site writes for its game (the capture's
// is emptied), so the selector reads which it may delete
const area86Html = siteMarkup(area86Viewer, 'body').replace(
  '<a href="#" title="Add images">',
  `<a href="javascript:LaunchChild('/multiimagehandler.aspx?relatedtype=Game&amp;relatedid=8836&amp;popup=1&amp;imagetype=Walkthrough','ImageUpload',1000,640)" title="Add images">`
);
// The upload window the selector reads, answered from its capture (the site can't be fetched from here): a delete's
// post gets the window back still listing the image, so it shows the site refusing
const answerUploadWindow = () => answerFetches({ '/multiimagehandler.aspx': imageHandler });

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

// A header holding the walkthrough's name and Add images link, and each image's name under it, with Insert with
// caption in its top right corner (none of these is the gamer's own upload, so none has Delete)
export const Open: Story = { beforeEach: [answerUploadWindow] };

// Area 86's images: the gamer's own upload (Image 1) has Delete beside Insert with caption, as the upload window shows it
export const WithOwnUpload: Story = {
  beforeEach: [answerUploadWindow],
  render: ({ on }) => <SitePage key={String(on)} html={area86Html} start={openedAsWritten} />,
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Delete Image 1' });
  }
};

// The feature mounts once it has found the selector's parts, after the story renders: its header shows it's listening
const improved = (canvasElement: HTMLElement): Promise<void> =>
  waitFor(() => expect(canvasElement.querySelector(`.${styles.improvedImageSelectorContainer}`)).not.toBeNull());

// A click outside the selector closes it (the canvas around it: nothing there has a role to find it by)
export const ClosedByClickOutside: Story = {
  beforeEach: [answerUploadWindow],
  play: async ({ canvasElement, userEvent }) => {
    await improved(canvasElement);
    await userEvent.click(canvasElement);
  }
};

// Escape closes it too
export const ClosedByEscape: Story = {
  beforeEach: [answerUploadWindow],
  play: async ({ canvasElement, userEvent }) => {
    await improved(canvasElement);
    await userEvent.keyboard('{Escape}');
  }
};
