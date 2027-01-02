import { bodyReady, waitForElement } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { rootClass } from '@ta-x-ui';

import staffStyles from '../../styles';
import attributes from '../attributes';

import content from './charcoal/content.scss';
import skin from './charcoal/skin.scss';
import { editorBodyReady } from './editor-loaded';

import type { Editor } from './editor-loaded';

const { tinymceTheme } = settings.staff.walkthrough.editWalkthroughPage;

// The editor's theme from the site's or the toggle's: `dark`, or `''` for light. The site's own light theme is `''`
// once switched and `normal` after a reload, so both read as light
export const editorTheme = (theme: string): string => (theme === 'dark' ? 'dark' : '');

// The editor's theme as the page loads: the one saved from its toggle, otherwise the site's
export const savedEditorTheme = async (): Promise<string> => {
  const saved = tinymceTheme.peek();
  if (saved !== null) {
    return editorTheme(saved);
  }

  const globalTheme = await waitForElement('.page, [data-theme]');
  return editorTheme(globalTheme?.getAttribute('data-theme') ?? '');
};

// The editor's skin and its theme on <body>, from the start of the page rather than once the editor is there: TinyMCE
// draws its toolbar and frame in its own white, which would otherwise show until our theme caught up
export const themeEditorEarly = async (): Promise<void> => {
  GM_addStyle(skin);
  const [body, theme] = await Promise.all([bodyReady(), savedEditorTheme()]);

  if (!body.hasAttribute(attributes.theme)) {
    body.setAttribute(attributes.theme, theme);
  }
};

// Themes the editor's own document as soon as it has its body, before its stylesheets have loaded (they paint it white
// until ours is in)
export const themeEditorDocument = async (editor: Editor | null): Promise<void> => {
  const body = editor && (await editorBodyReady(editor.iframe));
  if (!body) {
    return;
  }

  const editorDocument = body.ownerDocument;
  body.classList.add(rootClass, staffStyles.staff);
  body.setAttribute(attributes.tinymceTheme, await savedEditorTheme());

  const style = editorDocument.createElement('style');
  style.id = 'ta-x-dark-tinymce-style';
  style.textContent = content;
  (editorDocument.head ?? editorDocument.documentElement).appendChild(style);
};
