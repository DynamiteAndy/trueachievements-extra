import { allConcurrently } from '@ta-x-lib';
import { StaffRegex } from '@ta-x-site';

import { autoSaveNotification } from './auto-save-notification';
import { improveImageSelector } from './improved-image-selector';
import { restartAutosave } from './restart-autosave';
import { themeEditorEarly, tinymce } from './tinymce';

export default async (): Promise<void> => {
  if (!StaffRegex.Walkthroughs.Test.editWalkthroughUrl()) {
    return;
  }

  // The image selector, the two for autosaves and the editor's parts hand back their stops, which nothing here needs
  await allConcurrently<unknown>('Edit Walkthrough', [
    { name: 'staff:walkthrough:edit-walkthrough-page:theme-editor-early', task: themeEditorEarly },
    { name: 'staff:walkthrough:edit-walkthrough-page:improve-image-selector', task: improveImageSelector },
    { name: 'staff:walkthrough:edit-walkthrough-page:auto-save-notification', task: autoSaveNotification },
    { name: 'staff:walkthrough:edit-walkthrough-page:restart-autosave', task: restartAutosave },
    { name: 'staff:walkthrough:edit-walkthrough-page:tinymce', task: tinymce }
  ]);
};
