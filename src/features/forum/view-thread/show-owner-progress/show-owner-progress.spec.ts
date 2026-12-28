import * as taxFetch from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { settings } from '@ta-x-storage';
import {
  changeSettingLive,
  click,
  expectAppliesLive,
  fetchDocumentsThroughMemoizeFetch,
  find,
  neverFinds,
  readFixture,
  readRecording,
  recordedResponse,
  recordedUrl,
  required,
  setHtml,
  setSettings,
  submitAsk,
  tick,
  withoutUniqueIds
} from '@ta-x-test';
import { hideClass, AskLoaderStyles, EditableHeaderStyles, toastMessage } from '@ta-x-ui';

import { ownerProgressUrls } from './owner-progress-urls';
import styles from './styles';

import showOwnerProgress from '.';

describe('forum/view-thread/show-owner-progress', () => {
  const section = (): HTMLElement | null => document.querySelector(`.${styles.showOwnerProgress}`);
  // The ask loader in the section's body, which holds the loader, the ask panel and the walkthrough
  const askLoader = (): HTMLElement => find(`:scope > article > .${AskLoaderStyles.askLoaderContainer}`, section());
  // Loaded, with its panel showing
  const askShown = (): boolean =>
    askLoader().getAttribute('data-ta-x-loaded') === 'true' &&
    !find(`.${AskLoaderStyles.askLoaderAsk}`, section()).classList.contains(hideClass);
  const editorRows = (): HTMLElement[] => [
    ...required(section()).querySelectorAll<HTMLElement>(`.${styles.showOwnerProgressEditorRow}`)
  ];

  const typeLink = (url: string): void => void submitAsk(section(), url);
  // What a typed link with no walkthrough to show says
  const notFoundToast = { text: 'No published walkthrough was found at that link', type: 'warning' };

  // A walkthrough forum thread, at its own address
  const openThread = (fixture: string, threadId: string): void => {
    setHtml(`@ta-x-test-views/${fixture}`, {
      url: `https://www.trueachievements.com/forum/viewthread.aspx?tid=${threadId}`
    });
  };

  // Runs the feature, stopping it (unmounting the section) when the test ends: left mounted, its thread lookup (an
  // effect) can run during a later test, find the walkthrough that test remembered and fetch it past that test's stubs
  const run = async (): Promise<void> => {
    onTestFinished(showOwnerProgress());
    await tick();
  };

  beforeEach(() => {
    fetchDocumentsThroughMemoizeFetch();
    setSettings({ 'forum.viewThread.showOwnerProgress': true });
  });

  describe('where it adds nothing', () => {
    beforeEach(() => {
      openThread('forum-thread/gta-vi-walkthrough-not-published.html', '1737325');
    });

    test.each([
      {
        name: 'while it is off',
        setUp: () => setSettings({ 'forum.viewThread.showOwnerProgress': false })
      },
      {
        name: "when the forum's heading never shows",
        setUp: () => neverFinds('#oMessageThread .pagetitle')
      },
      {
        // Opus Castle's game forum (Game Discussion), on a thread whose title says walkthrough
        name: "in a forum that isn't the walkthrough forum",
        setUp: () => openThread('forum-thread/opus-castle-game-discussion.html', '1429953')
      }
    ])('should add nothing $name', async ({ setUp }) => {
      setUp();

      await run();

      expect(section()).toBeNull();
    });
  });

  describe('a thread whose first posts link no walkthrough', () => {
    // Only the walkthrough's announcement says which walkthrough it is: a reply linking the game (its achievements, in
    // this old thread) isn't followed to a walkthrough
    test('should ask for the link, following no game link in a reply', async () => {
      const memoizeFetch = vi.spyOn(taxFetch, 'memoizeFetch').mockResolvedValue('');
      openThread('forum-thread/track-and-field-walkthrough-not-published.html', '65446');

      await run();

      await vi.waitFor(() => expect(askShown()).toBe(true));
      expect(memoizeFetch).not.toHaveBeenCalled();
    });

    test.each([
      ['', null],
      ['invalid-url', notFoundToast],
      // One `new URL` can't read
      ['https://', notFoundToast],
      // The checks read the path alone, so another site's link is refused before anything is fetched
      ['https://www.example.com/game/Gears-of-War/walkthrough', notFoundToast],
      ['https://www.example.com/gears-of-war-walkthrough.htm', notFoundToast]
    ])(
      'should keep asking, fetching nothing, when "%s" is typed in, saying why unless it is empty',
      async (typed, toast) => {
        const memoizeFetch = vi.spyOn(taxFetch, 'memoizeFetch').mockResolvedValue('');
        openThread('forum-thread/track-and-field-walkthrough-not-published.html', '65446');
        await run();
        // Typed once the thread's own lookup has found nothing (the panel is there, hidden, while that lookup runs)
        await vi.waitFor(() => expect(askShown()).toBe(true));
        const head = vi.spyOn(taxFetch, 'fetchOk');

        typeLink(typed);
        await tick();

        expect(askShown()).toBe(true);
        expect(memoizeFetch).not.toHaveBeenCalled();
        expect(head).not.toHaveBeenCalled();
        expect(toastMessage.value).toEqual(toast);
      }
    );
  });

  // Grand Theft Auto VI's is still in development: its page says so, and lists no gamers yet
  test("should ask for the link, remembering nothing, when the linked game's walkthrough isn't published yet", async () => {
    openThread('forum-thread/gta-vi-walkthrough-not-published.html', '1737325');
    const memoizeFetch = vi
      .spyOn(taxFetch, 'memoizeFetch')
      .mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/gta-vi-in-development.html'));

    await run();

    await vi.waitFor(() => expect(askShown()).toBe(true));
    expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith(
      'https://www.trueachievements.com/game/Grand-Theft-Auto-VI/walkthrough'
    );
    expect(await ownerProgressUrls.get('1737325')).toBeNull();
  });

  // The first post's game link as other pages of the game, or a page of its walkthrough, which lists no gamers (the real
  // thread links the game's hub)
  test.each([
    'https://www.trueachievements.com/game/Tunic/achievements',
    'https://www.trueachievements.com/game/Tunic/walkthrough/2'
  ])("should look up the walkthrough's hub of a post linking %s", async (link) => {
    openThread('forum-thread/tunic-walkthrough.html', '1444278');
    find<HTMLAnchorElement>('a[href="https://www.trueachievements.com/game/Tunic"]').href = link;
    const memoizeFetch = vi
      .spyOn(taxFetch, 'memoizeFetch')
      .mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/tunic.html'));

    await run();

    await vi.waitFor(() => expect(memoizeFetch).toHaveBeenCalledOnce());
    expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/game/Tunic/walkthrough');
  });

  test("should pass over a post's link to another site's game page, for the next post's walkthrough link", async () => {
    openThread('forum-thread/tunic-walkthrough.html', '1444278');
    // Its path is a game's here too, but it's another site's, so it mustn't become that site's /walkthrough address
    find<HTMLAnchorElement>('a[href="https://www.trueachievements.com/game/Tunic"]').href =
      'https://www.xboxachievements.com/game/Tunic/achievements';
    const memoizeFetch = vi
      .spyOn(taxFetch, 'memoizeFetch')
      .mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/tunic.html'));

    await run();

    await vi.waitFor(() => expect(memoizeFetch).toHaveBeenCalledOnce());
    expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/game/Tunic/walkthrough');
  });

  test('should show the walkthrough a post in the thread links to', async () => {
    openThread('forum-thread/tunic-walkthrough.html', '1444278');
    const memoizeFetch = vi
      .spyOn(taxFetch, 'memoizeFetch')
      .mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/tunic.html'));

    await run();

    // The section looks its walkthrough up once it's on the page
    await vi.waitFor(() => expect(find('.thanks', section()).textContent.trim()).toBe('72'));
    expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/game/Tunic/walkthrough');
  });

  test("should pass over a post's old walkthrough link it can't follow (its HEAD request fails), for the next post's link", async () => {
    openThread('forum-thread/tunic-walkthrough.html', '1444278');
    const oldLink = 'https://www.trueachievements.com/tunic-walkthrough.htm';
    find<HTMLAnchorElement>('a[href="https://www.trueachievements.com/game/Tunic"]').href = oldLink;
    // fetchOk rejects with the site's answer when it isn't ok (or with the network's error)
    const head = vi.spyOn(taxFetch, 'fetchOk').mockRejectedValue(new Response('', { status: 500 }));
    const memoizeFetch = vi
      .spyOn(taxFetch, 'memoizeFetch')
      .mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/tunic.html'));

    await run();

    await vi.waitFor(() => expect(find('.thanks', section()).textContent.trim()).toBe('72'));
    expect(head).toHaveBeenCalledExactlyOnceWith(oldLink, { method: 'HEAD' });
    expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/game/Tunic/walkthrough');
  });

  // Older posts write the link out as its address, in the site's old format, instead of naming the walkthrough
  test("should follow a published post's link written out as its address", async () => {
    openThread('forum-thread/g-force-walkthrough.html', '440853');
    const walkthroughUrl = 'https://www.trueachievements.com/game/GForce/walkthrough';
    const head = vi.spyOn(taxFetch, 'fetchOk').mockResolvedValue({ url: walkthroughUrl } as Response);
    const memoizeFetch = vi
      .spyOn(taxFetch, 'memoizeFetch')
      .mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/g-force.html'));

    await run();

    await vi.waitFor(() => expect(find('.thanks', section()).textContent.trim()).toBe('9'));
    expect(head).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/g-force-walkthrough.htm', {
      method: 'HEAD'
    });
    expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith(walkthroughUrl);
  });

  describe("a thread whose walkthrough link is in the site's old format", () => {
    const walkthroughUrl = 'https://www.trueachievements.com/game/Gears-of-War/walkthrough';
    const oldWalkthroughUrl = 'https://www.trueachievements.com/gears-of-war-walkthrough.htm';
    // The site answers a walkthrough address that doesn't exist with a 404, which fetch throws
    const [notFound] = readRecording('@ta-x-test-views/game-walkthrough/not-found.json');
    const mistypedUrl = recordedUrl(required(notFound));
    // Another published walkthrough to change to, and one still in development, which lists no gamers
    const otherPublishedUrl = 'https://www.trueachievements.com/game/Tunic/walkthrough';
    const unpublishedUrl = 'https://www.trueachievements.com/game/Grand-Theft-Auto-VI/walkthrough';
    const pages = new Map([
      [walkthroughUrl, 'gears-of-war'],
      [otherPublishedUrl, 'tunic'],
      [unpublishedUrl, 'gta-vi-in-development']
    ]);

    // The old link redirects to the walkthrough's current address; the mistyped one isn't found
    const fetchPages = () => {
      vi.spyOn(taxFetch, 'fetchOk').mockImplementation(
        async (url: string) => ({ url: url === oldWalkthroughUrl ? walkthroughUrl : url }) as Response
      );
      return vi.spyOn(taxFetch, 'memoizeFetch').mockImplementation(async (url: string) => {
        if (url === mistypedUrl) {
          throw recordedResponse(required(notFound));
        }

        return readFixture(`@ta-x-test-views/game-walkthrough/${required(pages.get(url))}.html`);
      });
    };

    const openGearsOfWarThread = async (): Promise<void> => {
      await run();
      await vi.waitFor(() => expect(askLoader().getAttribute('data-ta-x-loaded')).toBe('true'));
    };

    // The thread without its published post, the one that links the walkthrough, so it asks
    const openAsking = async (): Promise<ReturnType<typeof fetchPages>> => {
      const memoizeFetch = fetchPages();
      find('#m2729801').remove();
      await openGearsOfWarThread();

      return memoizeFetch;
    };

    // The published post as older threads still have it (Mirror's Edge's, 387144), the same but for its link's address
    beforeEach(() => {
      openThread('forum-thread/gears-of-war-walkthrough.html', '286975');
      find<HTMLAnchorElement>(`.posts a[href="${walkthroughUrl}"]`).href = oldWalkthroughUrl;
    });

    test("should add the section above the aside's first full section, asking for the link", async () => {
      await openAsking();

      const aside = find('aside');
      expect([...aside.children].map((child) => child.tagName + '.' + child.className)).toEqual([
        'DIV.ad-wrap',
        `SECTION.purple ${styles.showOwnerProgress}`,
        'SECTION.red',
        'SECTION.smallpanel panelnavy top-article nb',
        'SECTION.smallpanel panelnavy',
        'DIV.ad-wrap'
      ]);
      // The loader goes once it asks
      expect(required(section()).querySelector('.ta-x-article-loader')).toBeNull();
      expect(askShown()).toBe(true);
    });

    test("should follow the published post's old link to the walkthrough and show its gamers and thanks", async () => {
      fetchPages();

      await openGearsOfWarThread();

      expect(find(`.${AskLoaderStyles.askLoaderAsk}`, section())).toHaveExactClasses([
        AskLoaderStyles.askLoaderAsk,
        hideClass
      ]);
      const rows = editorRows();
      expect(rows.map((row) => find(`.${styles.showOwnerProgressEditor}`, row).textContent.trim())).toEqual([
        'Gamer 1 (Owner)',
        'Gamer 2 (Editor)',
        'Gamer 3 (Overseer)',
        'Gamer 4 (Contributor)'
      ]);
      // Each picture stays linked to its gamer
      expect(rows.map((row) => required(row.firstElementChild).getAttribute('href'))).toEqual([
        '/gamer/Gamer+1',
        '/gamer/Gamer+2',
        '/gamer/Gamer+3',
        '/gamer/Gamer+4'
      ]);
      expect(find('.thanks span', section()).textContent).toBe('116');
      expect(await ownerProgressUrls.get('286975')).toBe(walkthroughUrl);
    });

    test('should accept an old walkthrough link typed into the ask panel', async () => {
      await openAsking();

      typeLink(oldWalkthroughUrl);

      await vi.waitFor(() => expect(editorRows()).toHaveLength(4));
      expect(await ownerProgressUrls.get('286975')).toBe(walkthroughUrl);
    });

    test.each([
      ['a walkthrough', '/game/Gears-of-War/walkthrough'],
      ['one of its pages', '/game/Gears-of-War/walkthrough/2']
    ])('should accept the path of %s typed into the ask panel, read against the page', async (_, path) => {
      const memoizeFetch = await openAsking();

      typeLink(path);

      await vi.waitFor(() => expect(editorRows()).toHaveLength(4));
      expect(memoizeFetch).toHaveBeenCalledWith(walkthroughUrl);
      expect(await ownerProgressUrls.get('286975')).toBe(walkthroughUrl);
      expect(toastMessage.value).toBeNull();
    });

    test("should ask again, saying why, when a link typed into the ask panel doesn't load", async () => {
      const memoizeFetch = await openAsking();

      typeLink(mistypedUrl);

      await vi.waitFor(() => expect(memoizeFetch).toHaveBeenCalledExactlyOnceWith(mistypedUrl));
      await vi.waitFor(() => expect(askShown()).toBe(true));
      expect(toastMessage.value).toEqual(notFoundToast);
      expect(await ownerProgressUrls.get('286975')).toBeNull();
    });

    // all-pages' fallbacks says so, with a link to open the page: it mustn't be replaced
    test("should leave it to the blocked page's own message when Cloudflare's check blocks the typed link's page", async () => {
      onTestFinished(() => {
        taxFetch.blockedFetch.value = null;
      });
      const memoizeFetch = await openAsking();
      memoizeFetch.mockImplementation((url: string) => {
        taxFetch.blockedFetch.value = { url, triedTab: true };
        return Promise.reject(new Response('', { status: 403, headers: { 'cf-mitigated': 'challenge' } }));
      });

      typeLink(walkthroughUrl);

      await vi.waitFor(() => expect(memoizeFetch).toHaveBeenCalledOnce());
      await vi.waitFor(() => expect(askShown()).toBe(true));
      expect(toastMessage.value).toBeNull();
    });

    test("should ask, saying why, when a typed link's page has no gamers involved, fetching only that page", async () => {
      const memoizeFetch = await openAsking();

      typeLink(unpublishedUrl);

      await vi.waitFor(() => expect(memoizeFetch).toHaveBeenCalledWith(unpublishedUrl));
      await vi.waitFor(() => expect(askShown()).toBe(true));
      expect(memoizeFetch.mock.calls.map(([url]) => url)).toEqual([unpublishedUrl]);
      expect(toastMessage.value).toEqual(notFoundToast);
      expect(await ownerProgressUrls.get('286975')).toBeNull();
    });

    // An older version remembered a thread's link on any site; its page's links would be shown as they are
    test('should fetch nothing for a link remembered on another site, and ask', async () => {
      const memoizeFetch = fetchPages();
      await ownerProgressUrls.set('286975', 'https://other.example/game/x/walkthrough');
      find('#m2729801').remove();

      await openGearsOfWarThread();

      expect(askShown()).toBe(true);
      expect(memoizeFetch).not.toHaveBeenCalled();
    });

    test('should ask, saying why, when the link the thread had no longer loads, and remember the one typed in instead', async () => {
      fetchPages();
      const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
      await ownerProgressUrls.set('286975', mistypedUrl);
      await openGearsOfWarThread();

      expect(askShown()).toBe(true);
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        'show-owner-progress',
        "the thread's walkthrough couldn't be read",
        expect.any(Response)
      );

      typeLink(walkthroughUrl);

      await vi.waitFor(() => expect(editorRows()).toHaveLength(4));
      expect(await ownerProgressUrls.get('286975')).toBe(walkthroughUrl);
    });
    describe('changing the linked walkthrough', () => {
      const linkLine = (): HTMLElement => find(`.${styles.showOwnerProgressLink}`, section());
      const pencil = (): HTMLElement => find(`.${EditableHeaderStyles.editableHeader} a`, linkLine());
      const cancel = (): HTMLElement => find('input[value="Cancel"]', section());
      const typed = (): string => find<HTMLInputElement>('input[type="text"]', section()).value;
      const openLoaded = async (): Promise<void> => {
        fetchPages();
        await openGearsOfWarThread();
        await vi.waitFor(() => expect(editorRows()).toHaveLength(4));
      };

      test('should show the linked walkthrough under its gamers, with a pencil to change it', async () => {
        await openLoaded();

        expect(find(`.${EditableHeaderStyles.editableHeader} > span`, linkLine()).textContent).toBe(
          'Linked walkthrough'
        );
        expect(pencil().getAttribute('title')).toBe('Change the walkthrough');
        expect(find(':scope > a', linkLine()).getAttribute('href')).toBe(walkthroughUrl);
        expect(find(':scope > a', linkLine()).textContent).toBe('/game/Gears-of-War/walkthrough');
      });

      test('should ask for another link from the pencil, with Cancel and no text, and Cancel shows it as it was', async () => {
        await openLoaded();
        const before = required(section()).outerHTML;

        click(pencil());

        expect(askShown()).toBe(true);
        expect(find(`.${AskLoaderStyles.askLoaderAsk}`, section()).querySelector(':scope > p')).toBeNull();
        expect(section()?.querySelector(`.${styles.showOwnerProgressLink}`)).toBeNull();

        click(cancel());

        expect(required(section()).outerHTML).toBe(before);
      });

      test('should show and remember the new walkthrough once its link is saved, the pencil then asking afresh', async () => {
        await openLoaded();
        click(pencil());

        typeLink(otherPublishedUrl);

        await vi.waitFor(() => expect(find(':scope > a', linkLine()).getAttribute('href')).toBe(otherPublishedUrl));
        expect(editorRows()).toHaveLength(3);
        expect(await ownerProgressUrls.get('286975')).toBe(otherPublishedUrl);

        click(pencil());
        expect(typed()).toBe('');
      });

      // A link that doesn't load (its save throws) and one that loads with no gamers (unpublished: nothing to show)
      test("should keep asking, still with Cancel back to the walkthrough shown, when a changed link doesn't lead to one", async () => {
        await openLoaded();
        click(pencil());

        typeLink(mistypedUrl);
        await vi.waitFor(() => expect(askShown()).toBe(true));
        typeLink(unpublishedUrl);
        await vi.waitFor(() => expect(askShown()).toBe(true));
        await tick();
        // Kept, to fix
        expect(typed()).toBe(unpublishedUrl);

        click(cancel());
        click(pencil());
        expect(typed()).toBe('');
        click(cancel());
        expect(find(':scope > a', linkLine()).getAttribute('href')).toBe(walkthroughUrl);
        expect(await ownerProgressUrls.get('286975')).toBe(walkthroughUrl);
      });
    });
  });

  describe('applied live', () => {
    beforeEach(() => {
      openThread('forum-thread/tunic-walkthrough.html', '1444278');
      vi.spyOn(taxFetch, 'memoizeFetch').mockResolvedValue(readFixture('@ta-x-test-views/game-walkthrough/tunic.html'));
    });

    test('should apply live: on, off and on again from the menu, off giving the page back exactly', async () => {
      setSettings({ 'forum.viewThread.showOwnerProgress': false });
      await run();

      // On again is a new ask form, with a field id of its own
      await expectAppliesLive(settings.forum.viewThread.showOwnerProgress, () =>
        withoutUniqueIds(document.body.innerHTML)
      );
    });

    test('should take out a section that has found its walkthrough, and show it again on again', async () => {
      await run();
      await vi.waitFor(() => expect(editorRows()).toHaveLength(3));

      await changeSettingLive(settings.forum.viewThread.showOwnerProgress, false);
      expect(section()).toBeNull();

      await changeSettingLive(settings.forum.viewThread.showOwnerProgress, true);
      await vi.waitFor(() => expect(find('.thanks', section()).textContent.trim()).toBe('72'));
    });
  });

  // Mad Riders' single-page walkthrough shows its gamers' pictures without linking them
  test('should show the gamers involved when their pictures are not linked', async () => {
    const madRidersUrl = 'https://www.trueachievements.com/game/Mad-Riders/walkthrough';
    openThread('forum-thread/gears-of-war-walkthrough.html', '162276');
    await ownerProgressUrls.set('162276', madRidersUrl);
    vi.spyOn(taxFetch, 'memoizeFetch').mockImplementation(async (url: string) =>
      url === madRidersUrl ? readFixture('@ta-x-test-views/game-walkthrough/mad-riders-single-page.html') : ''
    );

    await run();

    await vi.waitFor(() => expect(editorRows()).toHaveLength(3));
    const rows = editorRows();
    expect(
      rows.map((row) => [required(row.firstElementChild).tagName, required(row.firstElementChild).getAttribute('alt')])
    ).toEqual([
      ['IMG', 'Gamer 1'],
      ['IMG', 'Gamer 2'],
      ['IMG', 'Gamer 3']
    ]);
    expect(find(`.${styles.showOwnerProgressEditor}`, rows[0]).innerHTML).toBe(
      '<a href="/gamer/Gamer+1" rel="nofollow">Gamer 1</a> (Owner)'
    );
    expect(find('.thanks span', section()).textContent).toBe('4');
  });
});
