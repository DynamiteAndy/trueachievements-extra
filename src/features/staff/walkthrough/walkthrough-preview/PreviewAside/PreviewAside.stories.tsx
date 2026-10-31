import { mount } from '@ta-x-page';
import {
  answerFromCaptures,
  blud,
  type CapturedWalkthrough,
  forgetCaptures,
  markStaffPage,
  siteMarkup,
  xboxApps
} from '@ta-x-storybook';
import walkthroughPreview from '@ta-x-test-views/staff-walkthrough-preview/in-progress-whole-page.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { PreviewAside } from './PreviewAside';

// The preview's side column, filled as populate-aside-content fills it: mounted in the aside, taken out after. Storybook's
// address isn't a preview's, so it asks for the walkthrough
const OnPreview = () => {
  const aside = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!aside.current) {
      return undefined;
    }

    return mount(<PreviewAside />, aside.current).unmount;
  }, []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: siteMarkup(walkthroughPreview, 'main') }} />
      <aside ref={aside} />
    </div>
  );
};

// A walkthrough's pages answered from their captures while the story shows, the cache and remembered pages cleared after
const answering = (walkthrough: CapturedWalkthrough) => async () => {
  await forgetCaptures(walkthrough);
  const putFetchBack = answerFromCaptures(walkthrough);

  return async () => {
    putFetchBack();
    await forgetCaptures(walkthrough);
  };
};

// On #BLUD's preview, with the main column the site renders
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/PreviewAside',
  component: PreviewAside,
  beforeEach: markStaffPage,
  render: () => <OnPreview />
} satisfies Meta<typeof PreviewAside>;

export default meta;

type Story = StoryObj<typeof meta>;

// The walkthrough isn't known from the address: it asks for its id
export const Asking: Story = {};

// An id that isn't one typed in: it asks again, saying so
export const NotFound: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByRole('textbox', { name: 'Walkthrough Id' }), 'BLUD');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  }
};

// #BLUD's id typed in: its thanks and achievements, read from its captured pages
export const InProgressTypedIn: Story = {
  beforeEach: answering(blud),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByRole('textbox', { name: 'Walkthrough Id' }), blud.walkthroughId);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await canvas.findByText('Walkthrough Achievements');
  }
};

// A published walkthrough's id typed in: its thanks and achievements from its public page
export const PublishedTypedIn: Story = {
  beforeEach: answering(xboxApps),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByRole('textbox', { name: 'Walkthrough Id' }), xboxApps.walkthroughId);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await canvas.findByText('Walkthrough Achievements');
  }
};
