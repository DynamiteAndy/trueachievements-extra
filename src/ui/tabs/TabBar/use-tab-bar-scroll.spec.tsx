import { find, mountInPage, stubResizeObserver, useFakeTimers } from '@ta-x-test';
import { useRef } from 'preact/hooks';
import { act } from 'preact/test-utils';

import type { Mock } from 'vitest';

import styles from '../styles';
import { TabLink } from '../TabLink';

import { scrollTargetFor, useDragScroll, useMoreTabs, useScrollToSelected } from './use-tab-bar-scroll';

describe('useDragScroll', () => {
  // A tab bar with two tabs, dragged by the hook
  const Bar = () => {
    const tabBar = useRef<HTMLUListElement>(null);
    useDragScroll(tabBar);

    return (
      <ul ref={tabBar} class={styles.tabsLinkContainer}>
        {['one', 'two'].map((id) => (
          <TabLink key={id} id={id} selected={id === 'one'} onClick={() => undefined}>
            {id}
          </TabLink>
        ))}
      </ul>
    );
  };

  beforeEach(() => {
    mountInPage(<Bar />);
  });

  test('should let the tab bar be dragged sideways', () => {
    const bar = find<HTMLElement>(`.${styles.tabsLinkContainer}`);
    // happy-dom doesn't work pageX out from clientX
    const mouse = (type: string, pageX: number) =>
      bar.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true }), { pageX }));

    bar.scrollLeft = 30;
    mouse('mousedown', 100);
    expect(bar).toHaveExactClasses([styles.tabsLinkContainer, styles.tabScroll]);

    mouse('mousemove', 90);
    expect(bar.scrollLeft).toBe(60);

    mouse('mouseleave', 90);
    expect(bar).toHaveExactClasses([styles.tabsLinkContainer]);

    mouse('mousemove', 50);
    expect(bar.scrollLeft).toBe(60);
  });

  // A right press can open the context menu, which takes its release and would leave the drag going
  test.each([1, 2])('should not drag the tab bar with mouse button %i', (button) => {
    const bar = find<HTMLElement>(`.${styles.tabsLinkContainer}`);
    const mouse = (type: string, pageX: number) =>
      bar.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, button }), { pageX }));

    bar.scrollLeft = 30;
    mouse('mousedown', 100);
    mouse('mousemove', 90);

    expect(bar).toHaveExactClasses([styles.tabsLinkContainer]);
    expect(bar.scrollLeft).toBe(30);
  });

  describe('gliding on when let go', () => {
    let bar: HTMLElement;
    // Each event at the clock's time, as a real one: a mouse moves about once a frame
    const mouse = (type: string, pageX: number): void => {
      vi.advanceTimersToNextFrame();
      bar.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true }), { pageX }));
    };
    const drag = (): void => {
      mouse('mousedown', 100);
      mouse('mousemove', 95);
      mouse('mousemove', 90);
    };
    // How far the bar goes by itself in a while
    const slide = (): number => {
      const from = bar.scrollLeft;
      vi.advanceTimersByTime(3000);
      return bar.scrollLeft - from;
    };

    beforeEach(() => {
      useFakeTimers({ toFake: ['setTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
      bar = find<HTMLElement>(`.${styles.tabsLinkContainer}`);
    });

    test('should slide on at the speed of the drag, slowing to a stop', () => {
      drag();
      mouse('mouseup', 90);
      const steps = Array.from({ length: 3 }, () => {
        const from = bar.scrollLeft;
        vi.advanceTimersToNextFrame();
        return bar.scrollLeft - from;
      });

      expect(steps.map((step) => step.toFixed(2))).toEqual(['15.00', '14.25', '13.54']);
      expect(slide()).toBeGreaterThan(0);
      expect(slide()).toBe(0);
    });

    test('should stay where it is for someone who asked their system for less motion', () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' }) as MediaQueryList
      );
      drag();
      mouse('mouseup', 90);

      expect(slide()).toBe(0);
    });

    test('should stay where it is when the mouse had stopped before it was let go', () => {
      drag();
      vi.advanceTimersByTime(200);
      mouse('mouseup', 90);

      expect(slide()).toBe(0);
    });

    test('should stop at a press, and stay when that is let go without a drag', () => {
      drag();
      mouse('mouseup', 90);
      vi.advanceTimersToNextFrame();
      mouse('mousedown', 90);
      const pressedAt = bar.scrollLeft;
      mouse('mouseup', 90);

      expect(slide()).toBe(0);
      expect(bar.scrollLeft).toBe(pressedAt);
    });

    test('should stop at the wheel', () => {
      drag();
      mouse('mouseup', 90);
      vi.advanceTimersToNextFrame();
      bar.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true }));

      expect(slide()).toBe(0);
    });

    test('should stay when a tab is clicked just after a drag that left the bar', () => {
      drag();
      mouse('mouseleave', 90);
      mouse('mousedown', 50);
      mouse('mouseup', 50);

      expect(slide()).toBe(0);
    });
  });
});

describe('scrollTargetFor', () => {
  // A 300px bar with 600px of tabs, scrolled to scrollLeft, and a link whose box starts at linkLeft (as on screen) and
  // is 100px wide
  const measure = ({
    scrollLeft = 0,
    clientWidth = 300,
    linkLeft
  }: {
    scrollLeft?: number;
    clientWidth?: number;
    linkLeft: number;
  }) => {
    const bar = document.createElement('ul');
    const link = document.createElement('li');
    Object.defineProperty(bar, 'clientWidth', { value: clientWidth });
    Object.defineProperty(bar, 'scrollWidth', { value: 600 });
    Object.defineProperty(bar, 'scrollLeft', { value: scrollLeft });
    bar.getBoundingClientRect = () => ({ left: 10, width: clientWidth }) as DOMRect;
    link.getBoundingClientRect = () => ({ left: 10 + linkLeft, width: 100 }) as DOMRect;
    return scrollTargetFor(bar, link);
  };

  test('leaves a tab that is already in view', () => {
    expect(measure({ linkLeft: 150 })).toBeNull();
  });

  test("scrolls just far enough to show a tab past the bar's right edge, clear of the fade there", () => {
    // It runs from 250 to 350 in the content, so the bar scrolls 80px to end the fade's 30px past it
    expect(measure({ linkLeft: 250 })).toBe(80);
  });

  test('scrolls a tab in view but under a fade clear of it', () => {
    expect(measure({ linkLeft: 190 })).toBe(20);
    expect(measure({ scrollLeft: 200, linkLeft: 10 })).toBe(180);
  });

  test('scrolls no further than the bar goes for its first and last tabs, which have no fade past them', () => {
    expect(measure({ scrollLeft: 200, linkLeft: -200 })).toBe(0);
    // It runs from 500 to 600, the end of the content
    expect(measure({ linkLeft: 500 })).toBe(300);
    expect(measure({ scrollLeft: 300, linkLeft: 200 })).toBeNull();
  });

  test("scrolls back to show a tab past the bar's left edge, clear of the fade there", () => {
    // Scrolled 200px, a tab 50px left of the bar's edge starts at 150 in the content, less the fade's 30px
    expect(measure({ scrollLeft: 200, linkLeft: -50 })).toBe(120);
  });

  test('leaves a bar with no width alone (hidden, as in the closed settings menu)', () => {
    expect(measure({ clientWidth: 0, linkLeft: 250 })).toBeNull();
  });
});

describe('useScrollToSelected', () => {
  let bar: HTMLElement;
  let resizes: ReturnType<typeof stubResizeObserver>;
  let scrollTo: Mock<(options: ScrollToOptions) => void>;

  // A bar 100px wide holding a selected link 150px to 250px along, past its right edge and the last in it
  const Bar = ({ selected }: { selected: string }) => {
    const ref = useRef<HTMLUListElement>(null);
    useScrollToSelected(ref, selected);

    return (
      <ul ref={ref}>
        <li role="tab" aria-selected="true">
          {selected}
        </li>
      </ul>
    );
  };

  const mountBar = () => {
    const { root } = mountInPage(<Bar selected="two" />);
    bar = find('ul');
    Object.defineProperty(bar, 'clientWidth', { value: 100, configurable: true });
    Object.defineProperty(bar, 'scrollWidth', { value: 250, configurable: true });
    bar.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;
    find('li', bar).getBoundingClientRect = () => ({ left: 150, width: 100 }) as DOMRect;
    scrollTo = vi.fn<(options: ScrollToOptions) => void>();
    bar.scrollTo = scrollTo as HTMLElement['scrollTo'];
    return root;
  };

  beforeEach(() => {
    resizes = stubResizeObserver();
  });

  test("watches the bar's size through the shared resize observer", () => {
    mountBar();

    expect(resizes.observe).toHaveBeenCalledExactlyOnceWith(bar, expect.any(Function));
  });

  test('scrolls the selected tab into view at once when the bar resizes', () => {
    mountBar();

    resizes.resize(bar);

    // 250 - 100: just far enough to show the link's right edge
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 150, behavior: 'auto' });
  });

  // Someone who asked their system for less motion gets the jump, not the smooth scroll
  test.each([
    { motion: 'with motion on', reduced: false, behavior: 'smooth' },
    { motion: 'with reduced motion', reduced: true, behavior: 'auto' }
  ])('scrolls a newly selected tab into view ($behavior) $motion', async ({ reduced, behavior }) => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)' }) as MediaQueryList
    );
    const root = mountBar();
    scrollTo.mockClear();

    await act(() => root.render(<Bar selected="three" />));

    expect(scrollTo).toHaveBeenCalledWith({ left: 150, behavior });
  });

  test('stops watching once unmounted', async () => {
    const root = mountBar();

    expect(resizes.follows(bar)).toBe(true);
    await act(() => root.unmount());

    expect(resizes.follows(bar)).toBe(false);
  });
});

describe('useMoreTabs', () => {
  const Bar = ({ ids = ['one', 'two'] }: { ids?: string[] }) => {
    const ref = useRef<HTMLUListElement>(null);
    const { before, after } = useMoreTabs(
      ref,
      ids.map((id) => ({ id }))
    );

    return (
      <ul ref={ref} data-more={`${before} ${after}`}>
        {ids.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    );
  };

  // The bar's own sizes: what shows, what it holds and how far along it is
  const size = (bar: HTMLElement, clientWidth: number, scrollWidth: number, scrollLeft: number) => {
    Object.defineProperty(bar, 'clientWidth', { value: clientWidth, configurable: true });
    Object.defineProperty(bar, 'scrollWidth', { value: scrollWidth, configurable: true });
    Object.defineProperty(bar, 'scrollLeft', { value: scrollLeft, configurable: true });
  };

  test.each([
    { at: 'the start', scrollLeft: 0, more: 'false true' },
    { at: 'the middle', scrollLeft: 50, more: 'true true' },
    { at: 'the end', scrollLeft: 100, more: 'true false' },
    { at: 'a fraction short of the end', scrollLeft: 99.6, more: 'true false' }
  ])('says which edges have more tabs past them, scrolled to $at', async ({ scrollLeft, more }) => {
    mountInPage(<Bar />);
    const bar = find('ul');
    size(bar, 200, 300, scrollLeft);

    await act(() => void bar.dispatchEvent(new Event('scroll')));

    expect(bar.dataset.more).toBe(more);
  });

  test('says neither edge has once the bar is wide enough for them all', async () => {
    const resizes = stubResizeObserver();
    mountInPage(<Bar />);
    const bar = find('ul');
    size(bar, 200, 300, 0);
    await act(() => resizes.resize(bar));

    expect(bar.dataset.more).toBe('false true');
    size(bar, 300, 300, 0);
    await act(() => resizes.resize(bar));

    expect(bar.dataset.more).toBe('false false');
  });

  test('looks again when a tab changes size, one added later included', async () => {
    const resizes = stubResizeObserver();
    const { root } = mountInPage(<Bar />);
    const bar = find('ul');
    await act(() => root.render(<Bar ids={['one', 'two', 'three']} />));
    size(bar, 200, 300, 0);

    await act(() => resizes.resize(find('li:last-child', bar)));

    expect(bar.dataset.more).toBe('false true');
  });

  test('stops watching once unmounted', async () => {
    const resizes = stubResizeObserver();
    const { root } = mountInPage(<Bar />);

    expect(resizes.followedSizes()).toBe(3);
    await act(() => root.unmount());

    expect(resizes.followedSizes()).toBe(0);
  });
});
