// The site's walkthrough editor, running in a story as it does on the edit walkthrough page, for our script to change:
// the site's own TinyMCE, its settings, and the buttons the site adds to it

import { controllerButtons, controllerButtonStaticFolder } from '@ta-x-site';

import { addControllerButtons } from '../../src/features/staff/walkthrough/edit-walkthrough-page/tinymce/add-controller-buttons';
import { addInsertXboxImage } from '../../src/features/staff/walkthrough/edit-walkthrough-page/tinymce/insert-xbox-images';

import type {
  TinyMCEButtonSettings,
  TinyMCEEditor
} from '../../src/features/staff/walkthrough/edit-walkthrough-page/tinymce/tinymce-api';

// A menu button of the site's whose menu is text (ours are pictures)
interface TextMenuButton {
  type: 'menubutton';
  title: string;
  image: string;
  menu: { text: string; onclick: () => void }[];
}

// What's used of the editor here, past what our page functions use
interface SiteEditor extends TinyMCEEditor {
  selection: TinyMCEEditor['selection'] & { getContent: () => string };
  addButton: (name: string, settings: TinyMCEButtonSettings | TextMenuButton) => void;
  execCommand: (command: string, format?: string, value?: string) => void;
  on: (event: string, callback: () => void) => void;
  remove: () => void;
}

interface SiteTinyMCE {
  init: (settings: Record<string, unknown>) => void;
}

type FindElements = (
  selector: string,
  root?: ParentNode | null,
  found?: Element[] | null,
  among?: Element[]
) => Element[];

interface EditorWindow extends Window {
  tinymce?: SiteTinyMCE;
  jQuery?: {
    find: FindElements & {
      matches: (selector: string, among: Element[]) => Element[];
      matchesSelector: (element: Element, selector: string) => boolean;
      uniqueSort: (elements: Element[]) => Element[];
    };
    fn: object;
    expr: { ':': object };
    extend: typeof Object.assign;
  };
}

const editorWindow: EditorWindow = window;

// The browser's own search, taking what jQuery's takes: where to look (the document unless said), a list to add to, and
// elements to choose from rather than look for. A selector starting with `>` means the root's own children
const findElements: FindElements = (selector, root, found, among) => {
  const scoped = selector.replaceAll(/(^|,)\s*(?=>)/g, '$1:scope ');
  const list = found ?? [];
  list.push(...(among?.filter((element) => element.matches(scoped)) ?? (root ?? document).querySelectorAll(scoped)));

  return list;
};

// Each element once, in the page's order
const uniqueSort = (elements: Element[]): Element[] =>
  [...new Set(elements)].sort((one, other) =>
    one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  );

// All the site's TinyMCE needs of jQuery, which it won't start without: finding elements (`find`). The rest is where it
// adds its jQuery plugin, which nothing uses. So no jQuery is loaded
const jQueryStandIn: EditorWindow['jQuery'] = {
  find: Object.assign(findElements, {
    matches: (selector: string, among: Element[]) => findElements(selector, null, null, among),
    matchesSelector: (element: Element, selector: string) => element.matches(selector),
    uniqueSort
  }),
  fn: {},
  expr: { ':': {} },
  extend: Object.assign
};

// The site's TinyMCE 4, its plugins in the same file. Storybook's server forwards it, and the skin it loads, from the
// site as it does the site's fonts (main.ts), so there's no package of it here. Loaded once, as it stays on the page
const loadTinyMCE = async (): Promise<SiteTinyMCE> => {
  if (!editorWindow.tinymce) {
    editorWindow.jQuery = jQueryStandIn;
    await new Promise((done) => {
      const script = document.createElement('script');
      script.src = '/js-responsive/libs/tiny_mce/tinymce.min.js';
      script.addEventListener('load', done);
      script.addEventListener('error', done);
      document.head.append(script);
    });
    delete editorWindow.jQuery;
  }
  if (!editorWindow.tinymce) {
    throw new Error(
      "The site's editor didn't load. This story gets it from trueachievements.com: check the connection"
    );
  }

  return editorWindow.tinymce;
};

// The site's Add Image (its ImageViewer_Toggle): opens the image selector beside the button, under the toolbar, or
// closes it
const toggleImageSelector = (button: Element | null): void => {
  const selector = document.querySelector<HTMLElement>('.imageviewerholder');
  if (!selector) {
    return;
  }

  if (selector.style.display === 'block') {
    selector.style.display = 'none';
  } else {
    selector.style.display = 'block';
    button?.parentElement?.append(selector);
  }
};

// The site's Insert checklist item (its InsertCheckbox): the next number, around what's selected
const insertChecklistItem = (editor: SiteEditor): void => {
  const items = editor.getContent({ source_view: false }).matchAll(/\[checklist (\d+)\]/g);
  const last = Math.max(0, ...[...items].map(([, number]) => Number(number)));
  editor.insertContent(`[checklist ${last + 1}]${editor.selection.getContent()}[/checklist]`);
};

// Three of the achievements the site's Add Achievement lists for the captured page's game (Asdivine Dios)
const achievements = {
  'Bronze Honors': 'a274844/bronze-honors-achievement',
  'First Step': 'a274842/first-step-achievement',
  'Gold Honors': 'a274846/gold-honors-achievement'
};

// The buttons the site adds to the editor. It adds Controller Buttons and Insert Xbox captures just as our scripts for
// them do where it hasn't (so ours do nothing), so they're made by ours, with nothing to append them to: the toolbar's
// settings name them. Insert Xbox captures does nothing here, as it opens the site's list of the gamer's captures
const addSiteButtons = (editor: SiteEditor): void => {
  const append = (): void => undefined;
  addControllerButtons(editor, append, controllerButtons, controllerButtonStaticFolder);
  addInsertXboxImage(editor, append);
  editor.addButton('btnAchievements', {
    type: 'menubutton',
    title: 'Add Achievement',
    image: '/images/icons/achievementicon.png',
    menu: Object.entries(achievements).map(([text, path]) => ({
      text,
      onclick: () => editor.insertContent(`https://www.trueachievements.com/${path}`)
    }))
  });
  editor.addButton('btnAddImageViewer', {
    title: 'Add Image',
    image: '/images/icons/addimage.png',
    onclick: ({ target }) => toggleImageSelector(target.closest('.mce-btn'))
  });
  editor.addButton('btnAddChecklist', {
    title: 'Insert checklist item',
    image: '/images/icons/checkbox-checked.png',
    onclick: () => insertChecklistItem(editor)
  });
};

// The site's settings for it, as its edit page has them (`tinymce.activeEditor.settings` there). Left out: its autosave,
// its own sticky toolbar (ours takes its place) and its list of the tags it keeps. The height is its text box's there,
// from a stylesheet the captured page has no rule of. Save and Cancel do nothing, with nothing to save to
const siteSettings = {
  selector: '#txtWalkthrough',
  skin: 'light',
  menubar: false,
  height: 790,
  plugins:
    'lists link image print searchreplace wordcount visualchars fullscreen nonbreaking save table directionality paste textpattern anchor',
  toolbar1:
    'save print | undo redo selectall cut copy paste pastetext | table | btnControllerIcons | btnAchievements | btnAddGamerMedia | btnAddImageViewer | link unlink anchor | cancel',
  toolbar2:
    'formatselect alignleft aligncenter alignright alignjustify | bold italic underline strikethrough | bullist numlist outdent indent | removeformat | btnAddChecklist',
  inline_styles: false,
  browser_spellcheck: true,
  save_onsavecallback: () => undefined,
  save_oncancelcallback: () => undefined
};

// What our page scripts leave on the page: their <script>s, and what they listen for on the document. On the site both
// last as long as the page, and so the editor. A story's editor is made again on the same page each time a control
// changes, so without taking them off a colour picked would go to every editor before it too. Returns how to
const notePageScripts = (): (() => void) => {
  const listeners: Parameters<typeof document.addEventListener>[] = [];
  document.addEventListener = (...listener: Parameters<typeof document.addEventListener>) => {
    if (document.currentScript?.id.startsWith('ta-x-')) {
      listeners.push(listener);
    }
    Document.prototype.addEventListener.apply(document, listener);
  };

  return () => {
    // Back to the document's own
    Reflect.deleteProperty(document, 'addEventListener');
    listeners.forEach((listener) => document.removeEventListener(...listener));
    document.querySelectorAll('body > script[id^="ta-x-"]').forEach((script) => script.remove());
  };
};

// The skin's stylesheet, which TinyMCE adds as it starts and doesn't wait for: a dialog opened without it is laid out as
// wide as the page
const skinLoaded = async (): Promise<void> => {
  const skin = document.querySelector<HTMLLinkElement>('link[href*="skin.min.css"]');
  if (skin && !skin.sheet) {
    await new Promise((loaded) => skin.addEventListener('load', loaded, { once: true }));
  }
};

export interface StartedEditor {
  // Runs one of TinyMCE's commands, as its menus do
  command: (name: string) => void;
  remove: () => void;
}

// Starts the site's editor on the page's text box (#txtWalkthrough), and answers once it's ready to use; nothing if the
// page goes first (`signal`). Our script can start before it or after, as on the site
export const startSiteEditor = async (signal: AbortSignal): Promise<StartedEditor | undefined> => {
  const tinymce = await loadTinyMCE();
  if (signal.aborted) {
    return undefined;
  }

  const forgetPageScripts = notePageScripts();
  signal.addEventListener('abort', forgetPageScripts, { once: true });
  const editor = await new Promise<SiteEditor>((ready) => {
    tinymce.init({
      ...siteSettings,
      setup: (created: SiteEditor) => {
        addSiteButtons(created);
        created.on('init', () => ready(created));
      }
    });
  });
  await skinLoaded();

  return {
    command: (name) => editor.execCommand(name),
    remove: () => {
      editor.remove();
      // The menus, panels and dialogs it has opened, which it leaves on <body>
      document
        .querySelectorAll('body > .mce-container, body > .mce-widget, body > #mce-modal-block')
        .forEach((left) => left.remove());
    }
  };
};
