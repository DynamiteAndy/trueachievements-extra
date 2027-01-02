import { classNames } from '@ta-x-lib';
import { useEffect, useRef, useState } from 'preact/hooks';

import type { ComponentChildren } from 'preact';

import styles from '../styles';
import { hideToast, toastMessage } from '../toast-message';

type ToastType = 'info' | 'success' | 'warning' | 'danger';

export interface ToastMessage {
  text: ComponentChildren;
  type: ToastType;
  timeoutMs?: number;
  // How far along a run is, 0 to 1, drawn as the site's toast loader bar. A message with progress stays until the next
  // message or hideToast, and the next message takes its place without fading again
  progress?: number;
  // Stays, with a button to dismiss it, until dismissed or the next message: for a message the user may still need
  // once it would have faded
  untilDismissed?: boolean;
}

// Matches the site's .fade transition
export const FADE_MS = 300;
export const DEFAULT_TIMEOUT_MS = 3000;

type Phase = 'entering' | 'visible' | 'leaving';

// Renders the site's own jQuery toast markup (jq-toast-*) so it picks up the site's toast styling, and
// animates with the site's fade / fade-in classes. A new message replaces the current one, as $.toast does. It shows
// each message set on the toastMessage signal (showToast): fades it in, waits, fades it out and removes it. It stays
// while the pointer is over it or the focus is in it (a link in it can be reached and read), and waits its full time
// again once let go. A message with progress stays, and updates in place; one until dismissed stays until its button or
// the next message; a null message fades out the one showing.
export const Toast = () => {
  // Reading the signal re-renders this component whenever a new message is set
  const latest = toastMessage.value;
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [phase, setPhase] = useState<Phase>('entering');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const held = hovered || focused;
  // The message on show, for the effect below to tell a progress update from a new message
  const showingRef = useRef<ToastMessage | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Before the effect below, which then reads the message of the last render
  useEffect(() => {
    showingRef.current = message;
  });

  useEffect(() => {
    if (!latest) {
      if (!showingRef.current) {
        return undefined;
      }
      setPhase('leaving');
      const timer = setTimeout(() => setMessage(null), FADE_MS);
      return () => clearTimeout(timer);
    }

    // Following a progress message, it takes its place as it stands, so the run's updates don't flicker
    if (showingRef.current?.progress !== undefined) {
      setMessage(latest);
      setPhase('visible');
      return undefined;
    }

    let frame: number;

    setMessage(latest);
    setPhase('entering');

    // Two frames so the browser paints the faded-out state before fade-in starts the transition.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase('visible'));
    });

    // A newer message (or unmounting) stops this one's frames
    return () => cancelAnimationFrame(frame);
  }, [latest]);

  // Firefox fires no focusout when what has the focus is removed, as the last message's button or link is, so a new
  // message would seem to hold it still, and never leave
  useEffect(() => {
    setFocused(wrapRef.current?.contains(document.activeElement) ?? false);
  }, [message]);

  // The message leaves after its time, unless held; held while fading out, it comes back, unless it was taken away
  useEffect(() => {
    if (!message || message.progress !== undefined || message.untilDismissed) {
      return undefined;
    }
    if (held) {
      if (toastMessage.peek() === message) {
        setPhase((current) => (current === 'leaving' ? 'visible' : current));
      }
      return undefined;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(() => {
        setPhase('leaving');
        timers.push(setTimeout(() => setMessage(null), FADE_MS));
      }, message.timeoutMs ?? DEFAULT_TIMEOUT_MS)
    );

    // A newer message, a hold or unmounting stops the timers; a newer message or letting go starts them again
    return () => timers.forEach(clearTimeout);
  }, [message, held]);

  return (
    <div
      ref={wrapRef}
      class={`jq-toast-wrap bottom-right ${styles.toast}`}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusIn={() => setFocused(true)}
      onFocusOut={({ currentTarget, relatedTarget }) =>
        setFocused(relatedTarget instanceof Node && currentTarget.contains(relatedTarget))
      }
    >
      {message && (
        <div class={classNames('jq-toast-single', `style-${message.type}`, 'fade', phase === 'visible' && 'fade-in')}>
          {message.untilDismissed && (
            <button
              type="button"
              class={`close-jq-toast-single ${styles.toastClose}`}
              aria-label="Dismiss"
              onClick={() => hideToast(message)}
            >
              ×
            </button>
          )}
          <h2 class="jq-toast-heading">{message.text}</h2>
          {message.progress !== undefined && (
            <span
              class="jq-toast-loader"
              aria-hidden="true"
              style={{ width: `${Math.round(Math.min(Math.max(message.progress, 0), 1) * 100)}%` }}
            />
          )}
        </div>
      )}
    </div>
  );
};
