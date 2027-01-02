import { addClasses, resizeObserver } from '@ta-x-page';
import { useEffect, useState } from 'preact/hooks';

import type { FocusEventHandler, RefObject } from 'preact';

import styles from '../styles';

// A mouse this long without a move had stopped before it was let go, so the bar stays where it was put
const stoppedMs = 50;

// The width of the fade at an edge with more tabs past it, as in the tabs CSS
const fadeWidth = 30;

// Whether the user has asked their system for less motion
const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Lets a tab bar wider than its container be dragged sideways with the mouse, carrying on with a little momentum when
// let go, unless less motion is asked for (the tabs CSS hides the bar's scrollbar)
export const useDragScroll = (ref: RefObject<HTMLElement | null>): void => {
  useEffect(() => {
    const container = ref.current;

    if (!container) {
      return;
    }

    let startX = 0;
    let scrollLeft = 0;
    let velocity = 0;
    let movedAt = 0;
    let momentum = 0;

    const stopMomentum = () => cancelAnimationFrame(momentum);

    const glide = () => {
      container.scrollLeft += velocity;
      velocity *= 0.95;

      if (Math.abs(velocity) > 0.5) {
        momentum = requestAnimationFrame(glide);
      }
    };

    const move = (event: MouseEvent) => {
      event.preventDefault();

      const previous = container.scrollLeft;
      container.scrollLeft = scrollLeft - (event.pageX - startX) * 3;
      velocity = container.scrollLeft - previous;
      movedAt = event.timeStamp;
    };

    let giveScrollClassBack = (): void => undefined;

    const release = () => {
      giveScrollClassBack();
      container.removeEventListener('mousemove', move);
      container.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('mouseleave', release);
    };

    const onMouseUp = (event: MouseEvent) => {
      release();

      if (event.timeStamp - movedAt < stoppedMs && !prefersReducedMotion()) {
        momentum = requestAnimationFrame(glide);
      }
    };

    const press = (event: MouseEvent) => {
      // The left button only: where a right press opens the context menu, the menu takes its release, which would
      // leave the bar scrolling as the pointer moves
      if (event.button !== 0) {
        return;
      }

      giveScrollClassBack();
      giveScrollClassBack = addClasses(container, styles.tabScroll);
      startX = event.pageX;
      scrollLeft = container.scrollLeft;
      stopMomentum();
      // The last drag's speed, or letting go without a move would set the bar off again
      velocity = 0;

      container.addEventListener('mousemove', move);
      container.addEventListener('mouseup', onMouseUp);
      container.addEventListener('mouseleave', release);
    };

    container.addEventListener('mousedown', press);
    // Not passive: the page would scroll the bar from under the pointer before the event reached it
    container.addEventListener('wheel', stopMomentum);

    return () => {
      container.removeEventListener('mousedown', press);
      container.removeEventListener('wheel', stopMomentum);
      release();
      stopMomentum();
    };
  }, [ref]);
};

// Where the bar should scroll to so the link is fully in view and clear of the fades (an end tab has none past it), by
// the least distance: null if it already is, or if the bar has no width (hidden, e.g. inside the closed settings menu)
export const scrollTargetFor = (bar: HTMLElement, link: HTMLElement): number | null => {
  if (bar.clientWidth === 0) {
    return null;
  }

  const barBox = bar.getBoundingClientRect();
  const linkBox = link.getBoundingClientRect();
  const left = linkBox.left - barBox.left + bar.scrollLeft;
  const start = Math.max(left - fadeWidth, 0);
  const end = Math.min(left + linkBox.width + fadeWidth, bar.scrollWidth);

  if (start < bar.scrollLeft) {
    return start;
  }

  if (end > bar.scrollLeft + bar.clientWidth) {
    return end - bar.clientWidth;
  }

  return null;
};

const scrollToLink = (bar: HTMLElement, link: HTMLElement, behavior: ScrollBehavior): void => {
  const left = scrollTargetFor(bar, link);

  if (left !== null) {
    bar.scrollTo({ left, behavior });
  }
};

const scrollToSelected = (bar: HTMLElement, behavior: ScrollBehavior): void => {
  const link = bar.querySelector<HTMLElement>('[aria-selected="true"]');

  if (link) {
    scrollToLink(bar, link, behavior);
  }
};

const isTab = (target: EventTarget | null): target is HTMLElement =>
  target instanceof HTMLElement && target.getAttribute('role') === 'tab';

// Brings the tab the keyboard reaches clear of the fades, which the browser's own scroll leaves it under. Not for focus
// coming from another tab: the arrow keys select the tab they reach, so useScrollToSelected scrolls to it
export const scrollToFocused: FocusEventHandler<HTMLElement> = ({ currentTarget, target, relatedTarget }) => {
  if (
    isTab(target) &&
    target.matches(':focus-visible') &&
    !(isTab(relatedTarget) && currentTarget.contains(relatedTarget))
  ) {
    scrollToLink(currentTarget, target, 'auto');
  }
};

// Keeps a tab bar's selected tab in view: when the selection changes (smoothly), and when the bar gets a size or
// changes it (at once: e.g. the settings menu opening on a tab past the bar's edge, or the window resizing). Only the
// bar scrolls, never the page, and never while the user drags it (neither the selection nor its size changes then).
export const useScrollToSelected = (ref: RefObject<HTMLElement | null>, selected: string): void => {
  useEffect(() => {
    if (ref.current) {
      scrollToSelected(ref.current, prefersReducedMotion() ? 'auto' : 'smooth');
    }
  }, [ref, selected]);

  useEffect(() => {
    const bar = ref.current;

    if (!bar) {
      return;
    }

    // The shared observer; its stop function is the effect's cleanup
    return resizeObserver.observe(bar, () => scrollToSelected(bar, 'auto'));
  }, [ref]);
};

interface MoreTabs {
  before: boolean;
  after: boolean;
}

// Whether tabs lie past each edge of the bar, kept as it scrolls and as it or its tabs change size (a tab's label can
// fill in later)
export const useMoreTabs = (ref: RefObject<HTMLElement | null>, tabs: { id: string }[]): MoreTabs => {
  const [before, setBefore] = useState(false);
  const [after, setAfter] = useState(false);
  const ids = tabs.map(({ id }) => id).join();

  useEffect(() => {
    const bar = ref.current;

    if (!bar) {
      return;
    }

    const update = () => {
      // A bar scrolled to its end can stop a fraction of a pixel short
      setBefore(bar.scrollLeft >= 1);
      setAfter(bar.scrollWidth - bar.clientWidth - bar.scrollLeft >= 1);
    };

    update();
    bar.addEventListener('scroll', update, { passive: true });
    const stops = [bar, ...bar.children].map((element) => resizeObserver.observe(element, update));

    return () => {
      bar.removeEventListener('scroll', update);
      stops.forEach((stop) => stop());
    };
  }, [ref, ids]);

  return { before, after };
};
