type PutBack = () => unknown;

// A story's `beforeEach` that undoes its last run before the next: `beforeEach: eachRun(({ args }) => setUp(args))`.
// Storybook runs `beforeEach` again on every control change, but what it returned only once the story's left, so
// without this what one control's choice set up (a tab an import opened, a stand-in for fetch, a toast) is still there
// for the next. Settings need none of it: `withSettings`, `settingsOn` and `settingArgs` see to their own
export const eachRun = <Context>(
  setUp: (context: Context) => PutBack | Promise<PutBack>
): ((context: Context) => Promise<PutBack>) => {
  let putBack: PutBack | undefined;
  const undo = async (): Promise<void> => {
    const last = putBack;
    putBack = undefined;
    await last?.();
  };

  return async (context) => {
    await undo();
    putBack = await setUp(context);

    return undo;
  };
};
