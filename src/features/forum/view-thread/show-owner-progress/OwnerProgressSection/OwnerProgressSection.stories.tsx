import { memoizedFetches } from '@ta-x-fetch';
import { siteUrl } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import { settingsOn, siteMarkup } from '@ta-x-storybook';
import crashBandicootThread from '@ta-x-test-views/forum-thread/crash-bandicoot-walkthrough-not-published.html?raw';
import digimonSurviveThread from '@ta-x-test-views/forum-thread/digimon-survive-walkthrough.html?raw';
import digimonSurvive from '@ta-x-test-views/game-walkthrough/digimon-survive.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startShowOwnerProgress from '..';

import { OwnerProgressSection } from './OwnerProgressSection';

// The story's page stands in for the site: the feature reads only this site's pages, so the captured thread's links
// lead to the story's own address
const onThisPage = (page: string): string => page.replaceAll(siteUrl, window.location.origin);

// A captured walkthrough discussion thread's columns, with the feature started on it as it starts on a forum thread
const OnThread = ({ thread }: { thread: string }) => {
  useLayoutEffect(() => startShowOwnerProgress(), []);

  return <div class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(onThisPage(thread)) }} />;
};

// The walkthrough page the thread links, as if fetched before: in the fetch cache under the story's own address, taken
// out after the story
const digimonSurviveWalkthrough = async (): Promise<() => Promise<void>> => {
  const url = new URL('/game/Digimon-Survive/walkthrough', window.location.href).href;
  await memoizedFetches.set(url, digimonSurvive);

  return () => memoizedFetches.delete(url);
};

const meta = {
  title: 'Forum/View Thread/Show Owner Progress/OwnerProgressSection',
  component: OwnerProgressSection,
  render: (_args, { parameters }) => <OnThread thread={String(parameters.thread ?? digimonSurviveThread)} />,
  beforeEach: settingsOn(settings.forum.viewThread.showOwnerProgress)
} satisfies Meta;

export default meta;

// The feature mounts it, so its stories take no args
type Story = StoryObj;

// Digimon Survive's thread, whose "has now been published" post links its walkthrough
export const Found: Story = { beforeEach: digimonSurviveWalkthrough };

// The pencil clicked: it asks for another link, with Cancel back to the walkthrough shown
export const Changing: Story = {
  beforeEach: digimonSurviveWalkthrough,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Change the walkthrough' }));
  }
};

// Crash Bandicoot N. Sane Trilogy's thread: no post links a walkthrough, so it asks for the link
export const NotFound: Story = { parameters: { thread: crashBandicootThread } };
