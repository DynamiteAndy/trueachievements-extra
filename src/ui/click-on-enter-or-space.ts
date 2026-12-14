import type { KeyboardEventHandler } from 'preact';

// A key pressed with Alt, Ctrl or Cmd belongs to the browser or the system (Alt+Left is back), never to our controls
export const pressedWithModifier = (event: KeyboardEvent): boolean => event.altKey || event.ctrlKey || event.metaKey;

// Enter or Space, which click a button
export const pressesButton = (event: KeyboardEvent): boolean =>
  (event.key === 'Enter' || event.key === ' ') && !pressedWithModifier(event);

// For a control that keeps the site's element (a span, li or div its CSS styles) as a role="button" or role="tab": it
// takes Enter and Space as a real button does, a click, with Space not scrolling the page
export const clickOnEnterOrSpace: KeyboardEventHandler<HTMLElement> = (event) => {
  if (pressesButton(event)) {
    event.preventDefault();
    event.currentTarget.click();
  }
};
