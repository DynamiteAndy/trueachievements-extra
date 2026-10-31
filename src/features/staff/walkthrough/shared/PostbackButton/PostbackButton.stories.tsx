import { mount } from '@ta-x-page';
import { markStaffPage, siteMarkup } from '@ta-x-storybook';
import pageSelected from '@ta-x-test-views/staff-manage-walkthrough/page-selected.html?raw';
import walkthroughSelected from '@ta-x-test-views/staff-manage-walkthrough/walkthrough-selected.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { PostbackButton } from './PostbackButton';

type Props = ComponentProps<typeof PostbackButton>;

// The Action menu's first item on the captured manage page, Add page: its icon and text
const addPage = new DOMParser()
  .parseFromString(walkthroughSelected, 'text/html')
  .querySelector<HTMLImageElement>('#btnWalkthrough_Options li img');

// The captured manage page with a page selected, the button first in the details' buttons row, where the manage page's
// buttons go
const InButtonsRow = (props: Props) => {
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

    const { unmount } = mount(<PostbackButton {...props} />, buttons, buttons.firstChild);
    return unmount;
  }, [props]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Shared/PostbackButton',
  component: PostbackButton,
  render: InButtonsRow,
  args: {
    postback: 'btnAddPage',
    icon: addPage?.getAttribute('src') ?? '',
    text: addPage?.alt ?? '',
    wrapText: false
  },
  // Neither is set unless typed into
  argTypes: { id: { control: 'text' }, title: { control: 'text' } },
  beforeEach: markStaffPage
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Its text straight after the icon, as the site's own buttons have it. Wrap Text puts it in a span, as the Action
// menu's items have it; an id and a title (the tooltip) are as Ready for review mirrors the site's (btnAddPage, Add
// page)
export const PlainText: Story = {};
