import { rspack } from '@rspack/core';
import { merge } from 'rspack-merge';

import type { Configuration, RspackPluginInstance } from '@rspack/core';

import { createMetadata, devFilename, header } from './metadata.ts';
import { baseConfig, entryPath } from './rspack.base.conf.ts';

// The scripts Tampermonkey installs (Firefox has its own) are the header alone: its @require loads the debug build
const devUserscriptPlugin: RspackPluginInstance = {
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('DevUserscript', (compilation) => {
      compilation.hooks.processAssets.tap(
        { name: 'DevUserscript', stage: rspack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL },
        () => {
          for (const variant of ['dev', 'dev-firefox'] as const) {
            compilation.emitAsset(
              devFilename(variant),
              new rspack.sources.RawSource(`${header(createMetadata(variant))}\n`)
            );
          }
        }
      );
    });
  }
};

export default (): Configuration =>
  merge(baseConfig, {
    mode: 'development',
    entry: {
      // Preact's debug warnings and DevTools, the signal log, debug logging and request and response rewriting, ahead
      // of the script so they see every render, signal and request; the tab's off switch last, as it loads the shared
      // code (the ui barrel, Preact) the others must come before, and only has to run before the script claims the page
      debug: [
        './src/dev/start-mark.ts',
        './src/dev/devtools-hook.ts',
        './src/dev/preact-debug.ts',
        './src/dev/signals-debug.ts',
        './src/dev/debug-logging.ts',
        './src/dev/rewrite.ts',
        './src/dev/script-off.ts',
        entryPath
      ]
    },
    output: {
      filename: 'trueachievements-extras.[name].js'
    },
    devtool: 'eval-cheap-module-source-map',
    watchOptions: {
      ignored: /node_modules/
    },
    plugins: [devUserscriptPlugin]
  });
