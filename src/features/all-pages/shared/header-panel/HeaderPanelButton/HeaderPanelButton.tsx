import { classNames } from '@ta-x-lib';
import { clickOnEnterOrSpace } from '@ta-x-ui';

import type { Signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';

import { toggleHeaderPanel } from '../header-panel-open';
import styles from '../styles';

interface HeaderPanelButtonProps {
  open: Signal<boolean>;
  label: string;
  // Its own classes, one of them the hook its panel gives focus back to
  class: string;
  // The icon
  children: ComponentChildren;
}

// An icon in the site's header that opens and closes a panel, active while it's open. A div as the site's header styles
// it (with its gamer-page class), made a keyboard button
export const HeaderPanelButton = ({ open, label, class: classes, children }: HeaderPanelButtonProps) => (
  <div
    class={classNames(classes, styles.button, 'gamer-page', open.value && 'active')}
    role="button"
    tabIndex={0}
    aria-haspopup="dialog"
    aria-expanded={open.value}
    aria-label={label}
    onClick={() => toggleHeaderPanel(open)}
    onKeyDown={clickOnEnterOrSpace}
  >
    {children}
  </div>
);
