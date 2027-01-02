import nodeConsole from 'node:console';

import './leaks';
import './tampermonkey';
import './settings';
import './element';
import './services';
import './indexed-db';
import './network';
import './locks';
import './page';
import './matchers';

// Our shared barrels whose exports specs spy on (lib, fetch, page) as themselves, but in a module object specs can
// `vi.spyOn`. Applies to every spec; one that needs something else mocks the module itself, which wins.
vi.mock('@ta-x-lib', async () => await vi.importActual('@ta-x-lib'));
vi.mock('@ta-x-fetch', async () => await vi.importActual('@ta-x-fetch'));
vi.mock('@ta-x-page', async () => await vi.importActual('@ta-x-page'));

// What specs wait for is there almost at once, but Vitest leaves a longer pause between looks. Fake timers move on by the
// interval at each look, so there it stays. Once per worker, as the files in one share this vi
const { waitFor } = vi;
if (waitFor.name !== 'waitForSoon') {
  vi.waitFor = function waitForSoon(callback, options) {
    const given = typeof options === 'number' ? { timeout: options } : options;
    return waitFor(callback, vi.isFakeTimers() ? given : { interval: 5, ...given });
  };
}

// happy-dom reports each iframe and stylesheet it's told not to load (vitest.config.mts), on Node's own console rather
// than Vitest's
beforeEach(() => {
  const error = nodeConsole.error.bind(nodeConsole);
  vi.spyOn(nodeConsole, 'error').mockImplementation((...args) => {
    if (!String(args[0]).includes('loading is disabled')) {
      error(...args);
    }
  });
});

// Each test starts as a new tab would: nothing in its session storage
beforeEach(() => {
  sessionStorage.clear();
});
