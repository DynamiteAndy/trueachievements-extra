import { memoizedFetches } from '@ta-x-fetch';
import bludAchievements from '@ta-x-test-views/game-achievements/blud.html?raw';
import publicPage from '@ta-x-test-views/game-walkthrough/xbox-apps.html?raw';
import inProgressManagePage from '@ta-x-test-views/staff-manage-walkthrough/in-progress.html?raw';
import publishedManagePage from '@ta-x-test-views/staff-manage-walkthrough/published.html?raw';
import inProgressPreview from '@ta-x-test-views/staff-walkthrough-preview/in-progress.html?raw';
import publishedPreview from '@ta-x-test-views/staff-walkthrough-preview/published.html?raw';

import staffStyles from '../../src/features/staff/walkthrough/styles';
import { getAsideContent } from '../../src/features/staff/walkthrough/walkthrough-preview/aside-content';
import { previewPageWalkthroughs } from '../../src/features/staff/walkthrough/walkthrough-preview/preview-page-walkthroughs';

import type { WalkthroughPreview } from '../../src/features/staff/walkthrough/walkthrough-preview/WalkthroughPreviewAside';

// The staff walkthrough stories' captured walkthroughs: their pages answered from test/html, read as the preview's side
// column reads them
// The pages the side column reads for a walkthrough, captured: by a part of their address, and for a published one the
// public page its manage page's View public page post lands on
export interface CapturedWalkthrough {
  walkthroughId: string;
  pages: Record<string, string>;
  publicPage?: { url: string; html: string };
}

// #BLUD, In progress: its manage page, its preview (its game and thread) and its game's achievements
export const blud: CapturedWalkthrough = {
  walkthroughId: '4138',
  pages: {
    'managewalkthrough.aspx?walkthroughid=4138': inProgressManagePage,
    'walkthroughpreview.aspx?walkthroughid=4138': inProgressPreview,
    '/game/BLUD/achievements': bludAchievements
  }
};

// Xbox Apps That Don't Need A WT, Published: its pages from its preview, its thanks and achievements from its public page
export const xboxApps: CapturedWalkthrough = {
  walkthroughId: '1578',
  pages: {
    'managewalkthrough.aspx?walkthroughid=1578': publishedManagePage,
    'walkthroughpreview.aspx?walkthroughid=1578': publishedPreview
  },
  publicPage: { url: 'https://www.trueachievements.com/game/Xbox-One/walkthrough', html: publicPage }
};

// A page's answer at an address: one made here has none of its own, which the public page's check reads
const answer = (html: string, url: string): Response => {
  const response = new Response(html, { headers: { 'Content-Type': 'text/html' } });
  Object.defineProperty(response, 'url', { value: url });

  return response;
};

// Answers the walkthrough's pages from their captures, leaving every other request (Storybook's own) to the page's fetch.
// Hands back what puts the page's fetch back
export const answerFromCaptures = ({ pages, publicPage: landing }: CapturedWalkthrough): (() => void) => {
  const pageFetch = window.fetch;

  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : input.toString();

    if (landing && init?.method === 'POST' && url.includes('managewalkthrough.aspx')) {
      return answer(landing.html, landing.url);
    }

    const page = Object.entries(pages).find(([part]) => url.includes(part))?.[1];

    return page === undefined ? pageFetch(input, init) : answer(page, url);
  };

  return () => {
    window.fetch = pageFetch;
  };
};

// Drops what reading the walkthrough left in the cache and the pages remembered for it, so each read answers from the
// captures and nothing stays behind
export const forgetCaptures = async ({ walkthroughId, pages }: CapturedWalkthrough): Promise<void> => {
  const [fetched, remembered] = await Promise.all([
    memoizedFetches.keys().catch(() => []),
    previewPageWalkthroughs.keys().catch(() => [])
  ]);
  const rememberedForIt = await Promise.all(
    remembered.map(async (pageId) =>
      (await previewPageWalkthroughs.get(pageId).catch(() => null)) === walkthroughId ? [pageId] : []
    )
  );

  await Promise.all([
    ...fetched
      .filter((key) => Object.keys(pages).some((part) => key.includes(part)))
      .map((key) => memoizedFetches.delete(key).catch(() => undefined)),
    ...rememberedForIt.flat().map((pageId) => previewPageWalkthroughs.delete(pageId).catch(() => undefined))
  ]);
};

// The side column as the feature reads it from the walkthrough's captured pages: on the walkthrough's own preview, or
// on a page's preview (`pageId`), which lists the walkthrough's pages too. The address is a page preview's only while
// it's read, as the feature reads the address
export const readCapturedPreview = async (
  walkthrough: CapturedWalkthrough,
  pageId?: string
): Promise<WalkthroughPreview> => {
  const storybookAddress = window.location.href;
  await forgetCaptures(walkthrough);
  const putFetchBack = answerFromCaptures(walkthrough);

  if (pageId) {
    window.history.replaceState(
      window.history.state,
      '',
      `/staff/walkthrough/walkthroughpagepreview.aspx?pageid=${pageId}`
    );
  }

  try {
    const found = await getAsideContent(walkthrough.walkthroughId);

    if (found === null || found === 'remove') {
      throw new Error(`Walkthrough ${walkthrough.walkthroughId}'s captured pages gave no side column`);
    }

    return found;
  } finally {
    window.history.replaceState(window.history.state, '', storybookAddress);
    putFetchBack();
    await forgetCaptures(walkthrough);
  }
};

// Our styles for the staff pages hang off the body's staff class, as the staff entry adds it
export const markStaffPage = (): (() => void) => {
  document.body.classList.add(staffStyles.staff);

  return () => document.body.classList.remove(staffStyles.staff);
};
