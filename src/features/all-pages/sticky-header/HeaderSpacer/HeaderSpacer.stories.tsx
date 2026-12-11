import { siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/header-signed-in.html?raw';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import styles from '../styles';

import { HeaderSpacer } from './HeaderSpacer';

type Props = ComponentProps<typeof HeaderSpacer>;

// The site's signed-in header from a captured home page, straight in the page as the site's styles expect it and fixed
// by the sticky header's class, after the spacer that holds its place, given the header's height and background as
// StickyHeader reads them. The main column runs on long enough to scroll the spacer out of view
const BeforeSiteHeader = ({ onAtTopChange }: Pick<Props, 'onAtTopChange'>) => {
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
  render: ({ onAtTopChange }: Props) => <BeforeSiteHeader onAtTopChange={onAtTopChange} />,
  args: { height: 0, background: '', onAtTopChange: fn() },
  // Measured from the header, as StickyHeader measures them, so not controls
  argTypes: { height: { table: { disable: true } }, background: { table: { disable: true } } },
  beforeEach: () => () => window.scrollTo({ top: 0, behavior: 'instant' })
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// On screen: the page is at its top
export const AtTop: Story = {};

// Scrolled out of view, which it reports
export const ScrolledPast: Story = {
  play: () => {
    window.scrollTo({ top: 600, behavior: 'instant' });
  }
};
