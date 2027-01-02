import { settings } from '@ta-x-storage';
import { find, mountForTest, setHtml } from '@ta-x-test';

import type { VNode } from 'preact';

import { EditableHeader } from './editable-header';
import { SearchAndFilterButton } from './search-and-filter-button';
import { ListSetting } from './settings';

// The site's a { outline: 0 !important } takes the browser's ring off every link: base.scss puts one round our links
// drawn as buttons, for the keyboard only (happy-dom takes any focus as the keyboard's)
describe('the focus ring on links drawn as buttons', () => {
  const ringOf = (link: HTMLElement): string[] => {
    link.focus();
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(link);
    return [outlineStyle, outlineWidth, outlineOffset];
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/home-page/signed-in-header.html', { styles: true });
  });

  test.each<{ name: string; button: () => VNode; offset: string }>([
    {
      name: 'in a wrapper of ours',
      button: () => <EditableHeader label="Linked" icon="+" actionTitle="Add" onAction={() => undefined} />,
      offset: '2px'
    },
    {
      name: 'in a settings list',
      button: () => {
        settings.forum.threadFilterKeywords.value = ['guide'];
        return <ListSetting label="Keywords" buttonText="Add" setting={settings.forum.threadFilterKeywords} />;
      },
      offset: '2px'
    },
    {
      name: "with a class of ours, in the site's button look",
      button: () => (
        <SearchAndFilterButton class="ta-x-group-by-game-button" onClick={() => undefined}>
          Group
        </SearchAndFilterButton>
      ),
      offset: '-4px'
    }
  ])('should show on one $name', ({ button, offset }) => {
    mountForTest(button(), find('.page'));
    const link = find<HTMLElement>('.page > :last-child a[role="button"], .page > a[role="button"]');

    expect(ringOf(link)).toEqual(['solid', '2px', offset]);
  });

  test("should leave the site's own links as the site has them", () => {
    const link = find<HTMLElement>('header nav a[href]');
    const theirs = getComputedStyle(link).outlineStyle;

    expect(ringOf(link)[0]).toBe(theirs);
    expect(theirs).not.toBe('solid');
  });
});
