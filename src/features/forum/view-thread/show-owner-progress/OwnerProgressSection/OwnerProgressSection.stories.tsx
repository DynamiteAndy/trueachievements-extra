import { memoizedFetches } from '@ta-x-fetch';
import { waitForElement } from '@ta-x-page';
import { siteUrl } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import { choice, settingsOn, siteMarkup, whatsDone } from '@ta-x-storybook';
import ageOfEmpiresThread from '@ta-x-test-views/forum-thread/age-of-empires-2-walkthrough.html?raw';
import gForceThread from '@ta-x-test-views/forum-thread/g-force-walkthrough.html?raw';
import gearsOfWarThread from '@ta-x-test-views/forum-thread/gears-of-war-walkthrough.html?raw';
import gtaViThread from '@ta-x-test-views/forum-thread/gta-vi-walkthrough-not-published.html?raw';
import legoPiratesThread from '@ta-x-test-views/forum-thread/lego-pirates-walkthrough.html?raw';
import tunicThread from '@ta-x-test-views/forum-thread/tunic-walkthrough.html?raw';
import ageOfEmpires from '@ta-x-test-views/game-walkthrough/age-of-empires-2.html?raw';
import gForce from '@ta-x-test-views/game-walkthrough/g-force.html?raw';
import gearsOfWar from '@ta-x-test-views/game-walkthrough/gears-of-war.html?raw';
import gtaVi from '@ta-x-test-views/game-walkthrough/gta-vi-in-development.html?raw';
import legoPirates from '@ta-x-test-views/game-walkthrough/lego-pirates.html?raw';
import tunic from '@ta-x-test-views/game-walkthrough/tunic.html?raw';
import { AskLoaderStyles } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startShowOwnerProgress from '..';
import { ownerProgressUrls, rememberOwnerProgressUrl } from '../owner-progress-urls';

// Each captured walkthrough discussion thread, with the walkthrough its posts lead to: its path and its page. Grand Theft
// Auto VI's is still in development, so its page lists no gamers and the section asks for the link. Nothing on the first
// page of Age of Empires II's links its walkthrough: it's found as remembered for the thread, by its id in the address.
// G-Force's gives its walkthrough's old address, which the site redirects to the path
const threads = {
  tunic: {
    label: 'TUNIC: three gamers',
    thread: tunicThread,
    walkthrough: { path: '/game/Tunic/walkthrough', page: tunic }
  },
  gearsOfWar: {
    label: 'Gears of War: four gamers, one in each role',
    thread: gearsOfWarThread,
    walkthrough: { path: '/game/Gears-of-War/walkthrough', page: gearsOfWar }
  },
  legoPirates: {
    label: 'LEGO Pirates of the Caribbean: three gamers, an old thread that links the walkthrough itself',
    thread: legoPiratesThread,
    walkthrough: { path: '/game/LEGO-Pirates-of-the-Caribbean/walkthrough', page: legoPirates }
  },
  gForce: {
    label: "G-Force: three gamers, an old thread that gives the walkthrough's old address",
    thread: gForceThread,
    walkthrough: { path: '/game/GForce/walkthrough', page: gForce },
    oldPath: '/g-force-walkthrough.htm'
  },
  ageOfEmpires: {
    label: "Age of Empires II: two gamers, remembered from opening the walkthrough, as this page doesn't link it",
    thread: ageOfEmpiresThread,
    walkthrough: { path: '/game/Age-of-Empires-II-Definitive-Edition/walkthrough', page: ageOfEmpires },
    rememberedFor: '1152678'
  },
  gtaVi: {
    label: "Grand Theft Auto VI: its walkthrough isn't published yet, so it asks for the link",
    thread: gtaViThread,
    walkthrough: { path: '/game/Grand-Theft-Auto-VI/walkthrough', page: gtaVi }
  }
} as const;

type Thread = keyof typeof threads;

const states = {
  asFound: 'Nothing: the walkthrough the thread links',
  loading: 'Nothing yet: still looking the walkthrough up',
  changing: 'The pencil clicked: it asks for another link, with Cancel back to the walkthrough',
  cancelled: 'The pencil clicked, then Escape pressed: back to the walkthrough',
  saved: "The pencil clicked, and another walkthrough's link saved: that one's gamers",
  notFound: "The pencil clicked, and a link that isn't a walkthrough's saved: it stays, to fix"
} as const;

type State = keyof typeof states;

interface Args {
  thread: Thread;
  // Not offered for a thread whose walkthrough isn't published (Storybook leaves out an arg whose control is hidden)
  state?: State;
}

// The story's page stands in for the site: the feature reads only this site's pages, so the captured thread's links
// lead to the story's own address (an address it shows as text stays the site's)
const onThisPage = (page: string): string => page.replaceAll(`"${siteUrl}`, `"${window.location.origin}`);
const addressOf = (path: string): string => new URL(path, window.location.href).href;

// The thread's id in the story's address, as the thread's own has it, for its remembered walkthrough to be found by. The
// rest stays Storybook's, so a reload still finds the story. Returns the put-back
const atThread = (threadId: string): (() => void) => {
  const storybookAddress = window.location.href;
  const address = new URL(storybookAddress);
  address.searchParams.set('tid', threadId);
  window.history.replaceState(window.history.state, '', address);

  return () => window.history.replaceState(window.history.state, '', storybookAddress);
};

// Loading: a page's request never answered
const neverAnswered = new Promise<Response>(() => undefined);
// An old address: the site redirects it, so its answer has the current one
const redirectedTo = (url: string): Promise<Response> =>
  Promise.resolve(Object.defineProperty(new Response(), 'url', { value: url }));

// These addresses' requests answered so (every other goes through, Storybook's own included). Returns the put-back
const answering = (answers: Map<string, Promise<Response>>): (() => void) => {
  const fetchBefore = window.fetch;
  window.fetch = (input, init) =>
    answers.get(input instanceof Request ? input.url : new URL(input, window.location.href).href) ??
    fetchBefore(input, init);

  return () => {
    window.fetch = fetchBefore;
  };
};

// What the reader does once the walkthrough has loaded: the pencil, then Escape or a link saved in the form it opens
const act = async (state: State, root: HTMLElement | null, link: string, signal: AbortSignal): Promise<void> => {
  const pencil = await waitForElement<HTMLElement>('[title="Change the walkthrough"]', { root, signal });
  pencil?.click();
  if (!pencil || state === 'changing') {
    return;
  }

  const form = `.${AskLoaderStyles.askLoaderAsk}`;
  const field = await waitForElement<HTMLInputElement>(`${form} input[type="text"]`, { root, signal });
  if (!field) {
    return;
  }
  if (state === 'cancelled') {
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return;
  }
  field.value = state === 'saved' ? link : window.location.origin;
  field.closest(form)?.querySelector<HTMLElement>('input[type="submit"]')?.click();
};

// A captured walkthrough discussion thread's columns, with the feature started on it as it starts on a forum thread,
// then what the state says done. The walkthroughs are in the fetch cache as if fetched before, and taken out after
const OnThread = ({ thread, state = 'asFound' }: Args) => {
  const page = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stopping = new AbortController();
    const { signal } = stopping;
    const { walkthrough } = threads[thread];
    const { rememberedFor, oldPath } = threads[thread] as { rememberedFor?: string; oldPath?: string };
    const another = threads[thread === 'gearsOfWar' ? 'tunic' : 'gearsOfWar'].walkthrough;
    const url = addressOf(walkthrough.path);
    const anotherUrl = addressOf(another.path);
    const answers = new Map<string, Promise<Response>>();
    if (oldPath) {
      answers.set(addressOf(oldPath), redirectedTo(url));
    }
    if (state === 'loading') {
      answers.set(url, neverAnswered);
    }

    const start = async (): Promise<void> => {
      await memoizedFetches.set(anotherUrl, another.page);
      if (state === 'loading') {
        await memoizedFetches.delete(url);
      } else {
        await memoizedFetches.set(url, walkthrough.page);
      }
      if (rememberedFor) {
        await rememberOwnerProgressUrl(rememberedFor, url);
      }
      if (signal.aborted) {
        return;
      }
      if (rememberedFor) {
        signal.addEventListener('abort', atThread(rememberedFor));
      }
      signal.addEventListener('abort', answering(answers));
      signal.addEventListener('abort', startShowOwnerProgress());

      if (state !== 'asFound' && state !== 'loading') {
        await act(state, page.current, anotherUrl, signal);
      }
    };
    void start();

    return () => {
      stopping.abort();
      void memoizedFetches.delete(url);
      void memoizedFetches.delete(anotherUrl);
      if (rememberedFor) {
        void ownerProgressUrls.delete(rememberedFor);
      }
    };
  }, [thread, state]);

  return (
    <div
      ref={page}
      key={`${thread} ${state}`}
      class="main middle"
      dangerouslySetInnerHTML={{ __html: siteMarkup(onThisPage(threads[thread].thread)) }}
    />
  );
};

const meta = {
  title: 'Forum/View Thread/OwnerProgressSection',
  parameters: { sitePage: ({ thread }: Args) => threads[thread].thread },
  render: (args: Args) => <OnThread {...args} />,
  beforeEach: settingsOn(settings.forum.viewThread.showOwnerProgress),
  args: { thread: 'tunic', state: 'asFound' } as Args,
  argTypes: {
    thread: choice('Page', 'Page', Object.fromEntries(Object.entries(threads).map(([key, { label }]) => [key, label]))),
    state: choice('State', whatsDone, states, { arg: 'thread', neq: 'gtaVi' })
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSideColumn: Story = {};
