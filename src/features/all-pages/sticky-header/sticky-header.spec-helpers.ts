import { tick } from '@ta-x-test';
import { act } from 'preact/test-utils';

import stickyHeader from '.';

// Runs the feature, stopping it when the test ends (inside act, so its effects' clean-ups run; stopping again is
// harmless); resolves with its stop once the header it waits for is fixed
export const run = async (): Promise<() => void> => {
  let stop = (): void => undefined;
  await act(async () => {
    stop = stickyHeader();
    await tick();
  });
  onTestFinished(() => act(stop));

  return stop;
};
