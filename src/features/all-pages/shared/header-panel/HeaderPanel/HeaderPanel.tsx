import { classNames } from '@ta-x-lib';
import { clickOnEnterOrSpace, Cross, hideClass } from '@ta-x-ui';
import { useEffect, useRef } from 'preact/hooks';

import type { Signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';

import { closeHeaderPanels } from '../header-panel-open';
import styles from '../styles';

interface HeaderPanelProps {
  open: Signal<boolean>;
  // Its name to a screen reader, and its close's
  label: string;
  closeLabel: string;
  // Its own classes, after the shared ones
  class: string;
  // The hook class of the icon that opens it, which focus goes back to
  buttonClass: string;
  // What goes in its top bar, before the close
  bar: ComponentChildren;
  children: ComponentChildren;
}

// What Tab can reach in the panel: its links and controls, the close, and any other element given a tab stop (hidden
// tabs and collapsed groups left out, as Tab skips them: a collapsed group's content is inert, which checkVisibility
// doesn't see)
const tabbable = (panel: HTMLElement): HTMLElement[] =>
  [
    ...panel.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]'
    )
  ].filter((element) => element.tabIndex >= 0 && element.checkVisibility() && !element.closest('[inert]'));

// While the panel is open, Escape closes it and Tab goes round its controls rather than on to the page behind it. An
// Escape a control used itself (its default prevented: a list setting clearing its field) doesn't close it
const onKeyWhileOpen = (panel: HTMLElement, event: KeyboardEvent): void => {
  if (event.key === 'Escape' && !event.defaultPrevented) {
    event.preventDefault();
    closeHeaderPanels();
    return;
  }
  if (event.key !== 'Tab') {
    return;
  }

  const controls = tabbable(panel);
  const first = controls.at(0);
  const last = controls.at(-1);
  const focused = document.activeElement;
  const outside = focused === panel || !panel.contains(focused);
  const next = event.shiftKey ? (outside || focused === first) && last : (outside || focused === last) && first;
  if (next) {
    event.preventDefault();
    next.focus();
  }
};

// A panel opened from our icon in the site's header, in the look and place of the site's gamer panel: its top bar with a
// close, and its contents, over a backdrop that closes it too
export const HeaderPanel = ({
  open: openSignal,
  label,
  closeLabel,
  class: classes,
  buttonClass,
  bar,
  children
}: HeaderPanelProps) => {
  const open = openSignal.value;
  const dialog = useRef<HTMLDivElement>(null);

  // Open, focus moves into the panel (the dialog itself, so a screen reader reads its name) and its keys are listened
  // for; closed, focus goes back to its icon. Neither scrolls the page: the panel covers the page from its top
  useEffect(() => {
    const panel = dialog.current;
    if (!open || !panel) {
      return;
    }

    panel.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent): void => onKeyWhileOpen(panel, event);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.querySelector<HTMLElement>(`.${buttonClass}`)?.focus({ preventScroll: true });
    };
  }, [open, buttonClass]);

  return (
    <div
      ref={dialog}
      class={classNames(styles.jsPanel, styles.panel, classes, open ? 'nav-gamer open' : hideClass)}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
    >
      <div class="middle">
        <div class="wrap">
          <div class="labels">
            {bar}

            {/* A label as the site's panel styles its labels bar's (.labels label). A label can't be a button, so the
                keyboard button is the icon's wrapper inside it, an inline span adding no box of its own; a click on
                either closes */}
            <label class="close" onClick={closeHeaderPanels}>
              <span role="button" tabIndex={0} aria-label={closeLabel} onKeyDown={clickOnEnterOrSpace}>
                <Cross />
              </span>
            </label>
          </div>

          <div class="contents">{children}</div>
        </div>
      </div>

      <div class="close" aria-hidden="true" onClick={closeHeaderPanels}></div>
    </div>
  );
};
