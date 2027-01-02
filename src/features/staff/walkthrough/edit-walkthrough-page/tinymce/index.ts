import { allConcurrently } from '@ta-x-lib';
import { waitForElement } from '@ta-x-page';

import { addAchievementIcon } from './achievement-icon';
import { addControllerButtonsButton } from './add-controller-buttons';
import { appendColorPicker } from './append-color-picker';
import { buttonGroupScript } from './button-group';
import { editorLoaded, type Editor } from './editor-loaded';
import { themeEditorDocument } from './editor-theme';
import { fitWideTables } from './fit-wide-tables';
import { addInsertXboxImageButton } from './insert-xbox-images';
import { addSelectAllIcon } from './select-all-icon';
import { addSourceCodeButton } from './source-code-button';
import { stickyToolbar } from './sticky-toolbar';
import { addTextColorButtons } from './text-color-buttons';
import { addToggleThemeButton } from './toggle-theme-button';

export { themeEditorEarly } from './editor-theme';

const createButtonGroup = async (editor: Editor | null): Promise<void> => {
  if (!editor) {
    return;
  }

  await editor.loaded;

  document.body.appendChild(buttonGroupScript());
};

// The whole page is searched for the skin, as the head may not be parsed yet when the script starts. The function
// returned stops what keeps watching the editor (its sticky toolbar, its colour pickers, its theme, its tables)
export const tinymce = async (): Promise<(() => void) | undefined> => {
  if (!(await waitForElement('[href*="skin.min.css"]'))) {
    return undefined;
  }

  const container = await waitForElement('.mce-tinymce');
  if (!container) {
    return undefined;
  }

  // One wait for the editor's document, shared, so no part misses it by finding the iframe after it has loaded
  const iframe = await waitForElement<HTMLIFrameElement>('#txtWalkthrough_ifr');
  const editor: Editor | null = iframe ? { iframe, loaded: editorLoaded(iframe) } : null;

  const results = await Promise.all([
    allConcurrently<unknown>('Edit Walkthrough - TinyMCE', [
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:sticky-toolbar',
        task: () => stickyToolbar(container, editor)
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:append-color-picker',
        task: () => appendColorPicker(editor)
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:theme-editor-document',
        task: () => themeEditorDocument(editor)
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:fit-wide-tables',
        task: () => fitWideTables(editor)
      }
    ]),
    allConcurrently<unknown>('Edit Walkthrough - TinyMCE Buttons', [
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:create-button-group',
        task: () => createButtonGroup(editor)
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-insert-xbox-image-button',
        task: addInsertXboxImageButton
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-controller-buttons-button',
        task: addControllerButtonsButton
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-select-all-icon',
        task: addSelectAllIcon
      },
      {
        name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-achievement-icon',
        task: addAchievementIcon
      }
    ]),
    // One at a time: each finds our group at its own moment, so started together they'd go in it in a different order
    // from one page load to the next
    allConcurrently<unknown>(
      'Edit Walkthrough - TinyMCE TA-X Group',
      [
        {
          name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-text-color-buttons',
          task: addTextColorButtons
        },
        {
          name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-source-code-button',
          task: addSourceCodeButton
        },
        {
          name: 'staff:walkthrough:edit-walkthrough-page:tinymce:add-toggle-theme-button',
          task: () => addToggleThemeButton(editor)
        }
      ],
      1
    )
  ]);
  const stops = results.flat().filter((result): result is () => void => typeof result === 'function');

  return () => stops.forEach((stop) => stop());
};
