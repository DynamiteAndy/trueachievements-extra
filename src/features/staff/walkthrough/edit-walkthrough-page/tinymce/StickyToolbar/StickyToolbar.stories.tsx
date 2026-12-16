import { markStaffPage } from '@ta-x-storybook';
import tinymceEditor from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-editor.html?raw';
import ourGroup from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-our-group.html?raw';
import selectAll from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-select-all.html?raw';
import siteButtons from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-site-buttons.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import attributes from '../../attributes';
import skin from '../charcoal/skin.scss';
import { editorTheme } from '../editor-theme';
import { stickyToolbar } from '../sticky-toolbar';

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

// The captured editor, its toolbars given buttons from the captured groups (the editor's capture has none): the site's
// own and TinyMCE's Select all in the first row, ours in the second. The editing area is as tall as a long page's
const editorPage = (() => {
  const page = parse(tinymceEditor);
  const firstRow = parse(siteButtons).querySelector('.mce-toolbar');
  firstRow?.querySelector('.mce-container-body')?.append(...parse(selectAll).querySelectorAll('.mce-btn-group'));
  if (firstRow) {
    page.querySelector('.mce-toolbar.mce-first')?.replaceWith(firstRow);
  }
  page.querySelector('.mce-toolbar.mce-last')?.append(...parse(ourGroup).querySelectorAll('.mce-btn-group'));
  page.querySelector('#txtWalkthrough_ifr')?.setAttribute('style', 'width: 100%; height: 1200px; display: block');

  return page.querySelector('.admin-page')?.outerHTML ?? '';
})();

// Where the story scrolls the window to, in px from the editor's top
type ScrollTo = (editor: HTMLElement) => number;

// The editor in the canvas with room to scroll past it, the toolbar stuck as the edit page sticks it, then the window
// scrolled. Scrolled back to the top and the toolbar given back when the story goes
const EditPage = ({ scrollTo }: { scrollTo?: ScrollTo }) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(editorPage));
    const container = element.querySelector<HTMLElement>('.mce-tinymce');
    if (!container) {
      return undefined;
    }

    let gone = false;
    let stop: (() => void) | undefined;
    void stickyToolbar(container, null).then((unmount) => {
      stop = unmount;
      if (gone) {
        unmount?.();
      } else if (scrollTo) {
        window.scrollTo(0, container.getBoundingClientRect().top + window.scrollY + scrollTo(container));
      }
    });

    return () => {
      gone = true;
      stop?.();
      window.scrollTo(0, 0);
    };
  }, [scrollTo]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} style={{ paddingBottom: '100vh' }} />
    </div>
  );
};

// Where the window is scrolled to, by its control's name: not at all (the toolbar above the editing area, where the
// site draws it), the editor's top under the window's (the toolbar stays at the top, a spacer holding its place) or
// the editing area's bottom (the toolbar is pinned there rather than covering the status bar)
const scrolls: Record<string, ScrollTo | undefined> = {
  none: undefined,
  stuck: () => 400,
  atEnd: (editor) => editor.offsetHeight - 40
};

interface Args {
  scrolled: 'none' | 'stuck' | 'atEnd';
}

// The edit page's editor, with our skin added as the page starts (themeEditorEarly): its theme on <body>, from the
// site's as nothing is saved, and the staff pages' body class. There's no site header in the canvas, so the toolbar
// sticks to the window's top
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/TinyMCE/StickyToolbar',
  render: ({ scrolled }) => <EditPage scrollTo={scrolls[scrolled]} />,
  args: { scrolled: 'none' },
  argTypes: { scrolled: { control: 'inline-radio', options: Object.keys(scrolls) } },
  beforeEach: ({ globals }) => {
    const unmarkStaffPage = markStaffPage();
    document.body.setAttribute(attributes.theme, editorTheme(globals.theme === 'dark' ? 'dark' : ''));
    const style = GM_addStyle(skin);

    return () => {
      style.remove();
      document.body.removeAttribute(attributes.theme);
      unmarkStaffPage();
    };
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InPlace: Story = {};
