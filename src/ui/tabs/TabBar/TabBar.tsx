import { classNames } from '@ta-x-lib';
import { useRef } from 'preact/hooks';

import type { ComponentChildren, KeyboardEventHandler } from 'preact';

import { movedTo } from '../../arrow-keys';
import styles from '../styles';
import { TabLink } from '../TabLink';

import { scrollToFocused, useDragScroll, useMoreTabs, useScrollToSelected } from './use-tab-bar-scroll';

export interface Tab {
  id: string;
  label: ComponentChildren;
}

interface TabBarProps {
  tabs: Tab[];
  // The selected tab's id (useTabs)
  selected: string;
  onSelect: (id: string) => void;
  // The tab group's page-unique id (useTabs), shared with its TabContents' ids
  tabGroupId?: string;
  // The user's own classes on the bar, e.g. the site's tabs-nav
  class?: string;
  // Marks the selected tab with a line along its top instead of its bottom
  borderTop?: boolean;
}

// A tab group's bar: a link per tab, scrolling (or dragged) sideways when they don't all fit, and keeping the selected
// tab in view. An edge with more tabs past it fades out. The group keeps which is selected (useTabs) and shows the
// TabContent with the same id. The arrow keys (and Home and End) select the next tab and move the focus to it, as a tab
// list does
export const TabBar = ({ tabs, selected, onSelect, tabGroupId, class: classes, borderTop }: TabBarProps) => {
  const bar = useRef<HTMLUListElement>(null);
  useDragScroll(bar);
  useScrollToSelected(bar, selected);
  const more = useMoreTabs(bar, tabs);

  // The tab Tab reaches: the selected one or, while a view with no tab of its own is shown (the settings menu's
  // changelog), the first, so the bar can still be reached
  const tabStop = tabs.some(({ id }) => id === selected) ? selected : tabs.at(0)?.id;

  const onKeyDown: KeyboardEventHandler<HTMLUListElement> = (event) => {
    const links = [...event.currentTarget.children] as HTMLElement[];
    const to = movedTo(event, links);

    if (to === null) {
      return;
    }

    event.preventDefault();
    onSelect(tabs[to].id);
    // Only the bar scrolls to it (useScrollToSelected), never the page
    links[to].focus({ preventScroll: true });
  };

  return (
    <ul
      ref={bar}
      class={classNames(classes, styles.tabsLinkContainer)}
      role="tablist"
      data-more-before={more.before ? '' : undefined}
      data-more-after={more.after ? '' : undefined}
      onKeyDown={onKeyDown}
      onFocusIn={scrollToFocused}
    >
      {tabs.map(({ id, label }) => (
        <TabLink
          key={id}
          id={id}
          tabGroupId={tabGroupId}
          selected={selected === id}
          tabStop={tabStop === id}
          onClick={() => onSelect(id)}
          borderTop={borderTop}
        >
          {label}
        </TabLink>
      ))}
    </ul>
  );
};
