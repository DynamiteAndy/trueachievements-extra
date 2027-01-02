import { settings } from '@ta-x-storage';
import { mountForTest, setSettings } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { guideSiteDetails } from './site-pages';
import { useSiteLinks, type SectionSite, type SiteLinks } from './use-site-links';

import type { GuideLink } from './GuideLinks';

describe('game/shared/guide-sites/use-site-links', () => {
  const site: SectionSite = {
    ...guideSiteDetails['xbox-achievements'],
    enabled: settings.game.extraReviews.showXboxAchievementsReviews
  };
  // One list, as the features pass: a new one each render would be taken for the section going
  const sites = [site];
  const pages = [
    'https://www.xboxachievements.com/game/one/review/',
    'https://www.xboxachievements.com/game/two/review/'
  ];

  test("should import none of the section's pages waiting their turn once it's gone, and finish the one importing", async () => {
    setSettings({ 'game.extraReviews.showXboxAchievementsReviews': true });
    let handOver = (): void => undefined;
    const importFrom = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          handOver = resolve;
        })
    );
    const read = vi.fn((_url: string) => Promise.resolve(null));
    let siteLinks: SiteLinks<SectionSite, GuideLink> | undefined;

    const Section = () => {
      siteLinks = useSiteLinks<SectionSite, GuideLink, null>({
        sites,
        initialLinks: {
          'xbox-achievements': pages.map((url) => ({ url, guides: null, importing: false })),
          'playstation-trophies': [],
          'gamertag-nation': [],
          psnprofiles: []
        },
        feature: 'test',
        read,
        importFrom,
        toChanges: () => ({}),
        logArea: 'test',
        noun: 'review',
        newLink: (url) => ({ url, guides: null, importing: false }),
        link: () => null,
        unlink: () => undefined,
        forget: () => undefined
      });
      return null;
    };

    let root: ReturnType<typeof mountForTest> | undefined;
    await act(() => {
      root = mountForTest(<Section />, document.body.appendChild(document.createElement('div')));
    });
    await act(() => {
      pages.forEach((url) => siteLinks?.importLink(site, url));
    });
    await vi.waitFor(() => expect(importFrom).toHaveBeenCalledOnce());
    expect(siteLinks?.links['xbox-achievements'].map(({ waiting }) => waiting)).toEqual([false, true]);

    await act(() => root?.unmount());
    handOver();

    // The one importing reads back what it imported (its second read, after the one at its turn); the one waiting is
    // never read, nor imported
    await vi.waitFor(() => expect(read.mock.calls.filter(([url]) => url === pages[0])).toHaveLength(2));
    await act(() => Promise.resolve());
    expect(importFrom).toHaveBeenCalledOnce();
    expect(importFrom).toHaveBeenCalledWith(pages[0], expect.anything());
    expect(read).not.toHaveBeenCalledWith(pages[1]);
  });
});
