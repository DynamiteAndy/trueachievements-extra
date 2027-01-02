import { yieldToPage } from '@ta-x-lib';

// Resolves once the browser has drawn what's changed so far. A hidden tab draws nothing, so there it only yields
export const afterNextFrame = (): Promise<void> =>
  document.hidden ? yieldToPage() : new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
