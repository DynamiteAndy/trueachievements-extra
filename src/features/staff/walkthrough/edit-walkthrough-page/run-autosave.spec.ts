import vm from 'node:vm';

import { pageScript } from '@ta-x-page';

import { runAutosave } from './run-autosave';

// Run from its source in a context holding only the page's globals, as it is in the page
describe('staff/walkthrough/edit-walkthrough-page runAutosave', () => {
  test("should run the site's autosave once", () => {
    const autosave = vi.fn();

    vm.runInNewContext(pageScript(runAutosave), { window: { TinyMCE_AutoSave: autosave } });

    expect(autosave).toHaveBeenCalledOnce();
  });

  test('should do nothing, without throwing, on a page without it', () => {
    expect(() => vm.runInNewContext(pageScript(runAutosave), { window: {} })).not.toThrow();
  });
});
