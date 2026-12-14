// A page function (page/page-script.ts): the site's own autosave, which saves the editor and, once that works, sets off
// the next one
export const runAutosave = (): void => {
  (window as Window & { TinyMCE_AutoSave?: () => void }).TinyMCE_AutoSave?.();
};
