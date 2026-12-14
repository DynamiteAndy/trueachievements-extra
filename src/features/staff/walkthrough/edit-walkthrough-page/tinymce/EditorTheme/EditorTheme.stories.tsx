import { settings } from '@ta-x-storage';
import { markStaffPage } from '@ta-x-storybook';
import tinymceEditor from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-editor.html?raw';
import ourGroup from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-our-group.html?raw';
import selectAll from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-select-all.html?raw';
import siteButtons from '@ta-x-test-views/staff-edit-walkthrough-page/tinymce-site-buttons.html?raw';
import { rootClass } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import staffStyles from '../../../styles';
import attributes from '../../attributes';
import content from '../charcoal/content.scss';
import skin from '../charcoal/skin.scss';
import { editorLoaded } from '../editor-loaded';
import { savedEditorTheme } from '../editor-theme';
import { addThemeToggleIcons, syncThemes } from '../toggle-theme-button';

const { tinymceTheme } = settings.staff.walkthrough.editWalkthroughPage;

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

// The captured editor, its toolbars given buttons from the captured groups (the editor's capture has none): the site's
// own and TinyMCE's Select all in the first row, ours (with Toggle Theme) in the second
const editorPage = (() => {
  const page = parse(tinymceEditor);
  const firstRow = parse(siteButtons).querySelector('.mce-toolbar');
  firstRow?.querySelector('.mce-container-body')?.append(...parse(selectAll).querySelectorAll('.mce-btn-group'));
  if (firstRow) {
    page.querySelector('.mce-toolbar.mce-first')?.replaceWith(firstRow);
  }
  page.querySelector('.mce-toolbar.mce-last')?.append(...parse(ourGroup).querySelectorAll('.mce-btn-group'));
  page.querySelector('#txtWalkthrough_ifr')?.setAttribute('style', 'width: 100%; height: 300px; display: block');

  return page.querySelector('.admin-page')?.outerHTML ?? '';
})();

// The editor's document as TinyMCE gives it (its body #tinymce, empty here) and as Toggle Theme themes it
const fillEditor = async (iframe: HTMLIFrameElement): Promise<void> => {
  const editorDocument = iframe.contentDocument;
  if (!editorDocument) {
    return;
  }

  editorDocument.body.id = 'tinymce';
  editorDocument.body.classList.add('mce-content-body', rootClass, staffStyles.staff);
  editorDocument.body.setAttribute(attributes.tinymceTheme, await savedEditorTheme());
  const style = editorDocument.createElement('style');
  style.textContent = content;
  editorDocument.head.append(style);
};

// The editor in the canvas, its Toggle Theme drawn and set to the editor's theme, then kept in step as the edit page
// keeps it: with the site's theme (the toolbar's Theme), the toggle and the saved setting
const EditPage = () => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(editorPage));
    const iframe = element.querySelector<HTMLIFrameElement>('#txtWalkthrough_ifr');
    const themeToggle = element.querySelector<HTMLElement>(`[${attributes.tinymceTheme}]`);
    const globalTheme = element.closest<HTMLElement>('.page');
    if (!iframe || !themeToggle || !globalTheme) {
      return undefined;
    }

    let gone = false;
    let stop: (() => void) | undefined;
    void (async () => {
      const theme = await savedEditorTheme();
      document.body.setAttribute(attributes.theme, theme);
      themeToggle.setAttribute(attributes.tinymceTheme, theme);
      await fillEditor(iframe);
      await addThemeToggleIcons();
      if (!gone) {
        stop = syncThemes({ iframe, loaded: editorLoaded(iframe) }, globalTheme, themeToggle);
      }
    })();

    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

// What Toggle Theme saved, by its control's name: nothing (the editor takes the site's theme and follows the toolbar's
// Theme), dark (it stays dark on the light site) or light (it stays light on the dark site)
const savedThemes = { nothing: null, dark: 'dark', light: '' } as const;

interface Args {
  saved: keyof typeof savedThemes;
}

// The edit page's editor with our skin added as the page starts (themeEditorEarly) and the staff pages' body class.
// Toggle Theme's click is TinyMCE's (a page script added through its API), so it doesn't work here: the saved theme
// stands for it, set from its control (the editor drawn again when it changes, as the page reads it as it starts)
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/TinyMCE/EditorTheme',
  render: ({ saved }) => <EditPage key={saved} />,
  args: { saved: 'nothing' },
  argTypes: { saved: { control: 'inline-radio', options: Object.keys(savedThemes) } },
  decorators: [
    (Story, { args }) => {
      tinymceTheme.value = savedThemes[args.saved];
      return <Story />;
    }
  ],
  beforeEach: () => {
    const unmarkStaffPage = markStaffPage();
    const style = GM_addStyle(skin);
    const savedBefore = tinymceTheme.peek();

    return () => {
      tinymceTheme.value = savedBefore;
      style.remove();
      document.body.removeAttribute(attributes.theme);
      unmarkStaffPage();
    };
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FollowsSite: Story = {};
