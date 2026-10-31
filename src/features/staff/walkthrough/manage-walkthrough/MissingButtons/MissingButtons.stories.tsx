import { settings } from '@ta-x-storage';
import { markStaffPage, settingsOn, siteMarkup } from '@ta-x-storybook';
import pageSelected from '@ta-x-test-views/staff-manage-walkthrough/page-selected.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addMissingButtons } from '../add-missing-buttons';

import { MissingButtons } from './MissingButtons';

// The captured manage page with a page selected, with Add Missing Buttons started on it as the manage page starts it
// (it adds Ready for review to the details' buttons too), and stopped when the story goes
const ManagePage = () => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!page.current) {
      return undefined;
    }

    page.current.replaceChildren(document.createRange().createContextualFragment(siteMarkup(pageSelected, 'body')));
    return addMissingButtons();
  }, []);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/MissingButtons',
  component: MissingButtons,
  render: () => <ManagePage />,
  beforeEach: [markStaffPage, settingsOn(settings.staff.walkthrough.manageWalkthrough.addMissingButtons)]
} satisfies Meta<typeof MissingButtons>;

export default meta;

type Story = StoryObj<typeof meta>;

// Add page, Preview and View and edit content, which the site leaves out while a page is selected, above its Cancel and
// Save
export const PageSelected: Story = {};
