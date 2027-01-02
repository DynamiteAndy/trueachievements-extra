import { entryPath } from '../../build/rspack.base.conf';
import devConfig from '../../build/rspack.dev.conf';

// Preact's debug code looks for the DevTools hook as it loads, so the hook goes first. After the script, the off switch
// would find the page already claimed and a preset the settings already read. Before the debug files, the shared code
// they load would run ahead of Preact's hooks and the signal log
describe('build/rspack.dev.conf entry order', () => {
  test("should load the debug files, then the tab's off switch and settings, then the script", () => {
    const { debug } = devConfig().entry as { debug: string[] };

    expect(debug).toEqual([
      './src/dev/start-mark.ts',
      './src/dev/devtools-hook.ts',
      './src/dev/preact-debug.ts',
      './src/dev/signals-debug.ts',
      './src/dev/debug-logging.ts',
      './src/dev/rewrite.ts',
      './src/dev/script-off.ts',
      './src/dev/settings-preset.ts',
      entryPath
    ]);
  });
});
