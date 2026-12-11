import { mount } from '@ta-x-page';
import { markStaffPage, siteMarkup } from '@ta-x-storybook';
import pageSelected from '@ta-x-test-views/staff-manage-walkthrough/page-selected.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ReadyForReviewButton } from './ReadyForReviewButton';

// The captured manage page with a page selected, the button first in the details' buttons row, where Add Missing
// Buttons mounts it
const ManagePage = () => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(siteMarkup(pageSelected, 'body')));
    const buttons = element.querySelector('#chEditWalkthrough .buttons');
    if (!buttons) {
      return undefined;
    }

    const { unmount } = mount(<ReadyForReviewButton />, buttons, buttons.firstChild);
    return unmount;
  }, []);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/ReadyForReviewButton',
  component: ReadyForReviewButton,
  render: () => <ManagePage />,
  beforeEach: markStaffPage
} satisfies Meta<typeof ReadyForReviewButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// Before the site's Cancel and Save, which are all it leaves while a page is selected
export const PageSelected: Story = {};
