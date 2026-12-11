import { addClasses, mount } from '@ta-x-page';
import { markStaffPage, siteMarkup } from '@ta-x-storybook';
import imageViewer from '@ta-x-test-views/staff-edit-walkthrough-page/image-viewer.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { imageName } from '../ImprovedImageSelector/ImprovedImageSelector';
import styles from '../styles';

import { ImageTitle } from './ImageTitle';

type Props = { title: string };

// The captured selector's images' names, as the site titles them ('<name>' uploaded by <gamer> <date>)
const imageNames = [...new DOMParser().parseFromString(imageViewer, 'text/html').querySelectorAll('.ivimage img')].map(
  (image) => imageName(image.getAttribute('title') ?? '')
);

// The captured selector opened, as the improved selector styles it, with the title under its first image, where the
// improved selector portals each one
const InSelector = ({ title }: Props) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(siteMarkup(imageViewer, 'body')));
    const imageContainer = element.querySelector<HTMLElement>('.imageviewerholder');
    const anchor = element.querySelector('.ivimage a');
    if (!imageContainer || !anchor) {
      return undefined;
    }

    imageContainer.style.display = 'block';
    const giveClassBack = addClasses(imageContainer, styles.improvedImageSelector);
    const { unmount } = mount(<ImageTitle title={title} />, anchor);

    return () => {
      unmount();
      giveClassBack();
    };
  }, [title]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/ImageTitle',
  component: ImageTitle,
  render: InSelector,
  args: { title: imageNames[0] },
  // Any of the captured images' names; the longest wraps under its thumbnail
  argTypes: { title: { control: 'select', options: imageNames } },
  beforeEach: markStaffPage
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ImageName: Story = {};
