import { waitForElement } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  answerFetches,
  choice,
  eachRun,
  markStaffPage,
  settingArgs,
  settingToggle,
  startSiteEditor,
  toggle,
  whatsDone,
  type StartedEditor
} from '@ta-x-storybook';
import editPage from '@ta-x-test-views/staff-edit-walkthrough-page/asdivine-dios-edit-page.html?raw';
import uploadWindow from '@ta-x-test-views/staff-edit-walkthrough-page/image-handler-asdivine-dios.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import attributes from './attributes';
import { improveImageSelector } from './improved-image-selector';
import styles from './styles';
import { tinymce } from './tinymce';
import skin from './tinymce/charcoal/skin.scss';
import { savedEditorTheme } from './tinymce/editor-theme';

const { improvedImageSelector, leaveTableColorsEmpty, tinymceTheme } = settings.staff.walkthrough.editWalkthroughPage;
const fromArgs = settingArgs({ improvedSelector: improvedImageSelector, leaveTableColors: leaveTableColorsEmpty });

// The captured edit page (Asdivine Dios's), its text in the text box the site's editor starts on. The image selector's
// thumbnails are the placeholder at the size the site makes them (142 by 80)
const markup = (() => {
  const page = new DOMParser().parseFromString(editPage, 'text/html');
  page.querySelectorAll<HTMLImageElement>('img[title*="uploaded by"]').forEach((thumbnail) => {
    thumbnail.src = '/images/placeholder/thumb-ta-wide.svg';
    // Inline, as TinyMCE's own reset overrides the attributes once it's in the toolbar
    thumbnail.style.width = '142px';
    thumbnail.style.height = '80px';
  });

  return page.querySelector('.admin-page')?.outerHTML ?? '';
})();

// What the page has before our script draws anything: the staff pages' body class and our editor skin
// (themeEditorEarly), before the site's own as on the site, with the saved editor theme put back after
const onEditPage = (): (() => void) => {
  const unmarkStaffPage = markStaffPage();
  const style = GM_addStyle(skin);
  // The site's stays from the editor the last control change drew
  document.head.querySelector('[href*="skin.min.css"]')?.before(style);
  const savedBefore = tinymceTheme.peek();

  return () => {
    tinymceTheme.value = savedBefore;
    style.remove();
    document.body.removeAttribute(attributes.theme);
    unmarkStaffPage();
  };
};

// Toggle Theme as last used: never (null), so the editor follows the site's theme (the toolbar's Theme), or clicked,
// which keeps the editor dark or light whatever the site's theme
const themeButtons = {
  followsSite: { saved: null, label: "Never clicked: follows the site's theme" },
  keptDark: { saved: 'dark', label: 'Clicked to dark: stays dark on the light site' },
  keptLight: { saved: '', label: 'Clicked to light: stays light on the dark site' }
} as const;

// How far into the editor the window is scrolled, in px from its top: far enough for the toolbar to stay at the window's
// top (a spacer holding its place), or to the editing area's bottom (the toolbar is pinned there rather than covering
// the status bar). There's no site header in the canvas, so the toolbar sticks to the window's own top
const scrolls = {
  none: { label: 'Not at all: the toolbar in its place', into: undefined },
  stuck: { label: "Into the editor: the toolbar stuck to the window's top", into: () => 400 },
  atEnd: {
    label: "To the editor's end: the toolbar goes with it",
    into: (editor: HTMLElement) => editor.offsetHeight - 80
  }
} as const;

const scrollInto = (page: HTMLElement, scrolled: keyof typeof scrolls): void => {
  const { into } = scrolls[scrolled];
  const editor = page.querySelector<HTMLElement>('.mce-tinymce');
  if (into && editor) {
    window.scrollTo(0, editor.getBoundingClientRect().top + window.scrollY + into(editor));
  }
};

// What the reader does on the page: with the buttons our script adds to the editor, then with the image selector. Only
// the improved selector closes by itself; the site's own stays open until Add Image is clicked again
const actions = {
  nothing: 'Nothing: the page as it loads',
  sourceCode: "Source Code clicked: the page's HTML in a dialog, to edit; Ok puts it in the editor",
  textColor: "Text color's arrow clicked: a colour picker, with the site's colours under it",
  backgroundColor: "Background color's arrow clicked: the same picker, for the colour behind the text",
  tableColors: 'Table properties open at its Advanced tab: click Border color or Background color for the same picker',
  opened:
    "Add Image clicked: open; the improved one has the walkthrough's name and Add images on top, and each image's name under it",
  clickOutside: "Add Image clicked, then the page: the improved one closes, the site's own stays open",
  escape: "Add Image clicked, then Escape pressed: the improved one closes, the site's own stays open",
  deleting: "Add Image clicked, then an image's Delete image (improved only): greyed out until the site answers"
} as const;

const clickDelete = async (page: HTMLElement, signal: AbortSignal): Promise<void> => {
  // Once the selector has read which of the images can be deleted
  const deleteImage = await waitForElement<HTMLElement>('button[title="Delete image"]', { root: page, signal });
  const confirmBefore = window.confirm;
  window.confirm = () => true;
  try {
    deleteImage?.click();
  } finally {
    window.confirm = confirmBefore;
  }
};

type PageProps = Pick<StoryArgs, 'improvedSelector' | 'scrolled' | 'action'>;

const act = async (
  page: HTMLElement,
  editor: StartedEditor,
  { improvedSelector, action }: PageProps,
  signal: AbortSignal
): Promise<void> => {
  const click = (selector: string): void => page.querySelector<HTMLElement>(selector)?.click();
  const addImage = "[aria-label='Add Image']";

  switch (action) {
    case 'nothing':
      return;
    case 'sourceCode':
      click("[aria-label='Source Code']");
      return;
    case 'textColor':
      click("[aria-label='Text color'] .mce-open");
      return;
    case 'backgroundColor':
      click("[aria-label='Background color'] .mce-open");
      return;
    case 'tableColors':
      // Table > Table properties, for a new table, as the text has none. A picker opened here would close again: it does
      // on any scroll, and Storybook's accessibility check scrolls
      editor.command('mceInsertTable');
      document.querySelector<HTMLElement>('.mce-window .mce-tab:last-child')?.click();
      return;
    default:
  }

  // Once the page's selector is ours (with the setting off it stays the site's)
  if (improvedSelector) {
    await waitForElement(`.${styles.improvedImageSelectorContainer}`, { root: page, signal });
  }
  if (signal.aborted) {
    return;
  }

  click(addImage);
  if (action === 'deleting') {
    await clickDelete(page, signal);
  } else if (action === 'clickOutside') {
    page.click();
  } else if (action === 'escape') {
    // On the body, as a key press is: Storybook's own shortcuts read its target as an element
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }
};

// The page's start, under way or done. Storybook holds a control change until the last one's is (the meta's afterEach),
// as the change draws the page again, and a start cut short would go on to find the next one's editor
let starting: Promise<void> = Promise.resolve();

// The page as its entry (index.ts) starts it: the site's editor with our changes, and its image selector improved. Once
// they're in, the window is scrolled, then the reader's click made
const EditPage = ({ improvedSelector, scrolled, action }: PageProps) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    const gone = new AbortController();
    let stopEditor: (() => void) | undefined;
    element.replaceChildren(document.createRange().createContextualFragment(markup));
    const stopSelector = improveImageSelector();
    starting = (async () => {
      // The editor in its theme from the start (themeEditorEarly)
      document.body.setAttribute(attributes.theme, await savedEditorTheme());
      const [editor, stopOurs] = await Promise.all([startSiteEditor(gone.signal), tinymce()]);
      stopEditor = () => {
        stopOurs?.();
        editor?.remove();
      };
      if (gone.signal.aborted) {
        stopEditor();
      } else if (editor) {
        scrollInto(element, scrolled);
        await act(element, editor, { improvedSelector, scrolled, action }, gone.signal);
      }
    })();

    return () => {
      gone.abort();
      stopSelector();
      stopEditor?.();
      element.replaceChildren();
      window.scrollTo(0, 0);
    };
  }, [improvedSelector, scrolled, action]);

  // In the page's main column, as the staff pages hold their .admin-page, with room to scroll to the editor's end
  return (
    <div class="main middle no-aside">
      <main class="no-aside" ref={page} style={{ paddingBottom: '100vh' }} />
    </div>
  );
};

// The upload window of someone else's images: the site gives only the gamer's own uploads Delete image
const othersUploads = uploadWindow.replaceAll(/<a [^>]*title="Delete image">.*?<\/a>/g, '');

// The upload window the selector reads, answered from its capture (the site can't be fetched from here). A delete's
// post never gets its answer in `deleting`; clicked by hand, it gets the window back still listing the image, as when
// the site refuses
const answerUploadWindow = ({ args: { ownImages = true, action } }: { args: StoryArgs }): (() => void) => {
  const putFetchBack = answerFetches({ '/multiimagehandler.aspx': ownImages ? uploadWindow : othersUploads });
  const answerFromCapture = window.fetch;
  window.fetch = (input, init) =>
    init?.method === 'POST' && action === 'deleting'
      ? new Promise<Response>(() => undefined)
      : answerFromCapture(input, init);

  return putFetchBack;
};

interface StoryArgs {
  // Hidden while one is deleted, as only the gamer's own can be (Storybook leaves out an arg whose control is hidden)
  ownImages?: boolean;
  // The setting: off shows the site's own selector, to compare
  improvedSelector: boolean;
  // The setting, shown while Table properties is open, where it's seen
  leaveTableColors?: boolean;
  themeButton: keyof typeof themeButtons;
  scrolled: keyof typeof scrolls;
  action: keyof typeof actions;
}

const labelsOf = (options: Record<string, { label: string }>): Record<string, string> =>
  Object.fromEntries(Object.entries(options).map(([key, { label }]) => [key, label]));

// What we change on the edit page: its editor (Text color, Background color, Source Code and Toggle Theme on its
// toolbar, our dark theme, our Select all and Add Achievement icons, colour pickers in its table dialog, the toolbar kept
// in view) and the image selector Add Image opens. It's the site's own editor, so the site's buttons work too, bar the
// few that need the site (helpers/site-editor.ts). The page is drawn again when Toggle Theme's control changes, as the
// saved theme is read as it starts, and when the table colours' does, as Table properties reads it as it opens
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/EditWalkthroughPage',
  render: ({ ownImages, improvedSelector, leaveTableColors, themeButton, scrolled, action }) => (
    <EditPage
      key={`${themeButton} ${ownImages} ${leaveTableColors}`}
      improvedSelector={improvedSelector}
      scrolled={scrolled}
      action={action}
    />
  ),
  args: {
    ownImages: true,
    improvedSelector: true,
    leaveTableColors: false,
    themeButton: 'followsSite',
    scrolled: 'none',
    action: 'nothing'
  },
  argTypes: {
    ownImages: toggle('Page', "The images are the gamer's own uploads, so can be deleted", {
      arg: 'action',
      neq: 'deleting'
    }),
    improvedSelector: settingToggle('Improved Image Selector'),
    leaveTableColors: settingToggle('Leave Table Colours Empty', { arg: 'action', eq: 'tableColors' }),
    themeButton: choice('State', 'Toggle Theme button', labelsOf(themeButtons)),
    scrolled: choice('State', 'Scrolled', labelsOf(scrolls)),
    action: choice('State', whatsDone, actions)
  },
  decorators: [
    fromArgs.decorator,
    (Story, { args }) => {
      tinymceTheme.value = themeButtons[args.themeButton].saved;
      return <Story />;
    }
  ],
  parameters: { sitePage: editPage },
  beforeEach: [eachRun(onEditPage), fromArgs.beforeEach, eachRun(answerUploadWindow)],
  afterEach: () => starting
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WholePage: Story = {};
