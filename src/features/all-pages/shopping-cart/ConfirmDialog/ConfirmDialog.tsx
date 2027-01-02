import { useUniqueId } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import { HeaderPanelStyles } from '../../shared/header-panel';
import styles from '../styles';

interface ConfirmDialogProps {
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
  // Once it has closed, whatever was answered
  onClose: () => void;
}

// Asks before the basket does something, over the page. The browser's own modal dialog: it keeps focus inside and gives
// it back to the button pressed. Cancel comes first, so it's what has focus
export const ConfirmDialog = ({ question, confirmLabel, onConfirm, onClose }: ConfirmDialogProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useUniqueId('ta-x-shopping-cart-confirm');
  const close = (): void => dialog.current?.close();

  useLayoutEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      class={styles.confirm}
      aria-labelledby={id}
      onClose={onClose}
      // The dialog's own box is filled by its contents, so a click on the dialog itself is on the backdrop
      onClick={(event) => event.target === event.currentTarget && close()}
      // Its Escape and Tab aren't the basket's, which would close too
      onKeyDown={(event) => event.stopPropagation()}
    >
      <p id={id}>{question}</p>
      <div class={HeaderPanelStyles.footer}>
        <ul class="list-links buttons">
          <li>
            <button type="button" onClick={close}>
              Cancel
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                close();
                onConfirm();
              }}
            >
              {confirmLabel}
            </button>
          </li>
        </ul>
      </div>
    </dialog>
  );
};
