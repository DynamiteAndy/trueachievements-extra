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
import { addSelectAllIcon } from '../select-all-icon';

import { SelectAllIcon } from './SelectAllIcon';

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

// The captured editor, its toolbars given buttons from the captured groups (the editor's capture has none): the site's
// own and TinyMCE's Select all in the first row, ours in the second
const editorPage = (() => {
  const page = parse(tinymceEditor);
  const firstRow = parse(siteButtons).querySelector('.mce-toolbar');
  firstRow?.querySelector('.mce-container-body')?.append(...parse(selectAll).querySelectorAll('.mce-btn-group'));
  if (firstRow) {
    page.querySelector('.mce-toolbar.mce-first')?.replaceWith(firstRow);
  }
  page.querySelector('.mce-toolbar.mce-last')?.append(...parse(ourGroup).querySelectorAll('.mce-btn-group'));

  return page.querySelector('.admin-page')?.outerHTML ?? '';
})();

// The editor in the canvas, with the icon drawn in its Select all button as the edit page draws it
const InToolbar = () => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (page.current) {
      page.current.replaceChildren(document.createRange().createContextualFragment(editorPage));
      void addSelectAllIcon();
    }
  }, []);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

// The edit page's editor, with our skin added as the page starts (themeEditorEarly): its theme on <body>, from the
// site's as nothing is saved, and the staff pages' body class
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/TinyMCE/SelectAllIcon',
  component: SelectAllIcon,
  render: InToolbar,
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
} satisfies Meta<typeof SelectAllIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

// In TinyMCE's Select all button, the third of its group (the site's skin draws nothing there)
export const InSelectAllButton: Story = {};
