import { mutationObserver } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { useLayoutEffect, useState } from 'preact/hooks';

import attributes from '../../attributes';
import { editorTheme } from '../editor-theme';

import type { Editor } from '../editor-loaded';

const { tinymceTheme } = settings.staff.walkthrough.editWalkthroughPage;

// A format menu's previews (Paragraph's Heading 1 and the like) are styled by TinyMCE once, from the editor's content,
// when the menu first opens, and only the dark theme gives them colours. A menu opened before the theme changes would
// keep them: without them, they take the menu's
const clearPreviewColours = (): void =>
  document.querySelectorAll<HTMLElement>('body > .mce-menu .mce-text[style]').forEach(({ style }) => {
    style.removeProperty('color');
    style.removeProperty('background-color');
  });

const themeOf = (globalTheme: HTMLElement): string => editorTheme(globalTheme.getAttribute('data-theme') ?? '');

interface EditorThemeProps {
  editor: Editor;
  // The site's theme holder (div.page's data-theme)
  globalTheme: HTMLElement;
  // Our Toggle Theme button, whose theme attribute a click flips
  themeToggle: HTMLElement;
}

// A controller keeping the editor's theme in step with its toggle, with the site's theme and with the saved setting.
// Clicking the toggle saves its theme. The saved theme, picked here or in another tab, or the site's until one is picked,
// is what the editor's document, the page's body (which themes the toolbar and its menus) and the toggle show. Renders
// nothing
export const EditorTheme = ({ editor, globalTheme, themeToggle }: EditorThemeProps) => {
  const [siteTheme, setSiteTheme] = useState(() => themeOf(globalTheme));
  const theme = editorTheme(tinymceTheme.value ?? siteTheme);

  // Watched from the mount, as the toggle and the site can change straight away
  useLayoutEffect(
    () => mutationObserver.onAttributeChange(globalTheme, ['data-theme'], () => setSiteTheme(themeOf(globalTheme))),
    [globalTheme]
  );

  useLayoutEffect(
    () =>
      mutationObserver.onAttributeChange(themeToggle, [attributes.tinymceTheme], () => {
        const toggled = themeToggle.getAttribute(attributes.tinymceTheme);
        // A click flips the toggle away from the theme on show. Set below to match that theme, it's no pick to save
        if (toggled !== null && editorTheme(toggled) !== editorTheme(tinymceTheme.peek() ?? themeOf(globalTheme))) {
          tinymceTheme.value = editorTheme(toggled);
        }
      }),
    [globalTheme, themeToggle]
  );

  useLayoutEffect(() => {
    if (document.body.getAttribute(attributes.theme) !== theme) {
      clearPreviewColours();
      document.body.setAttribute(attributes.theme, theme);
    }
    editor.iframe.contentDocument?.querySelector('#tinymce')?.setAttribute(attributes.tinymceTheme, theme);
    if (themeToggle.getAttribute(attributes.tinymceTheme) !== theme) {
      themeToggle.setAttribute(attributes.tinymceTheme, theme);
    }
  }, [theme, editor, themeToggle]);

  return null;
};
