import { signal } from '@preact/signals';

import type { ToastMessage } from './Toast';

// The latest message for the site's toast. Toast shows it; anything can set it through showToast, before or after
// the toast is mounted (it shows once it is). Null takes the message showing away.
export const toastMessage = signal<ToastMessage | null>(null);

// Shows a message in the site's toast, replacing any showing. Each call is a new object, so the same text twice shows
// twice. Returns the message as shown, which hideToast takes.
export const showToast = (message: ToastMessage): ToastMessage => {
  const shown = { ...message };
  toastMessage.value = shown;
  return shown;
};

// Takes a message away, if it is still the one showing: a newer message from elsewhere stays
export const hideToast = (message: ToastMessage): void => {
  if (toastMessage.value === message) {
    toastMessage.value = null;
  }
};
