import { useFakeTimers } from '@ta-x-test';

import { afterNextFrame } from './after-next-frame';

describe('all-pages/shopping-cart/after-next-frame', () => {
  test('should resolve in a task after the next frame', async () => {
    useFakeTimers();
    const order: string[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      setTimeout(() => {
        callback(0);
        order.push('frame');
        // Still before the browser draws: what the callback resolves runs ahead of this
        queueMicrotask(() => order.push('drawing'));
      }, 5);

      return 1;
    });

    void afterNextFrame().then(() => order.push('resolved'));
    await vi.advanceTimersByTimeAsync(20);

    expect(order).toEqual(['frame', 'drawing', 'resolved']);
  });

  test('should not wait for a frame in a hidden tab, which draws none', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);

    await afterNextFrame();

    expect(frame).not.toHaveBeenCalled();
  });
});
