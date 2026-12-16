import { siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/signed-in-header.html?raw';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import styles from '../styles';

import { HeaderSpacer } from './HeaderSpacer';

type Props = ComponentProps<typeof HeaderSpacer>;

// Scrolled past (the story's own arg): the page scrolled down far enough to take the spacer out of view, which it
// reports
type Args = Props & { scrolledPast: boolean };

// The site's signed-in header from the home page captured for stories (drawn with its CSS, `sitePage`), straight in
// the page as the site's styles expect it and fixed by the sticky header's class, after the spacer that holds its
// place, given the header's height and background as StickyHeader reads them. The main column runs on long enough to
// scroll the spacer out of view
const BeforeSiteHeader = ({ onAtTopChange, scrolledPast }: Pick<Args, 'onAtTopChange' | 'scrolledPast'>) => {
  const header = useRef<HTMLElement>(null);
  const [measured, setMeasured] = useState<{ height: number; background: string }>();

  useLayoutEffect(() => {
    if (header.current) {
      setMeasured({
        height: header.current.offsetHeight,
        background: getComputedStyle(header.current).backgroundColor
      });
    }
  }, []);

  useLayoutEffect(() => {
    window.scrollTo({ top: scrolledPast ? 600 : 0, behavior: 'instant' });
  }, [scrolledPast]);

  return (
    <>
      {measured && <HeaderSpacer {...measured} onAtTopChange={onAtTopChange} />}
      <header
        ref={header}
        class={styles.stickyHeader}
        dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }}
      />
      <div class="main middle" style={{ height: '300vh' }} />
    </>
  );
};

const meta = {
  title: 'All Pages/Sticky Header/HeaderSpacer',
  component: HeaderSpacer,
  render: ({ onAtTopChange, scrolledPast }: Args) => (
    <BeforeSiteHeader onAtTopChange={onAtTopChange} scrolledPast={scrolledPast} />
  ),
  parameters: { sitePage: headerSignedIn },
  args: { height: 0, background: '', onAtTopChange: fn(), scrolledPast: false },
  // Measured from the header, as StickyHeader measures them, so not controls
  argTypes: { height: { table: { disable: true } }, background: { table: { disable: true } } },
  beforeEach: () => () => window.scrollTo({ top: 0, behavior: 'instant' })
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BeforeTheSiteHeader: Story = {};
