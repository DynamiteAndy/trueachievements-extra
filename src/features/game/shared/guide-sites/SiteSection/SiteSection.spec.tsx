import { settings } from '@ta-x-storage';
import { click, find, findByText, mountForTest, setHtml, setSettings } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { guideSiteDetails } from '../site-pages';
import { useSiteLinks, type SectionSite } from '../use-site-links';

import type { GuideLink } from '../GuideLinks';
import type { SectionPost } from '../PostList';

import { SiteSection } from './SiteSection';

describe('game/shared/guide-sites/SiteSection', () => {
  const { extraReviews } = settings.game;
  // Three sites, each turned on by one of Extra Reviews' settings
  const sites: SectionSite[] = [
    { ...guideSiteDetails['xbox-achievements'], enabled: extraReviews.showXboxAchievementsReviews },
    { ...guideSiteDetails['playstation-trophies'], enabled: extraReviews.showPlaystationTrophiesReviews },
    { ...guideSiteDetails['gamertag-nation'], enabled: extraReviews.showGamertagNationReviews }
  ];
  const turnOn = (on: Partial<Record<'xbox' | 'playstation' | 'gamertag', boolean>>): void =>
    setSettings({
      ...(on.xbox === undefined ? {} : { 'game.extraReviews.showXboxAchievementsReviews': on.xbox }),
      ...(on.playstation === undefined ? {} : { 'game.extraReviews.showPlaystationTrophiesReviews': on.playstation }),
      ...(on.gamertag === undefined ? {} : { 'game.extraReviews.showGamertagNationReviews': on.gamertag })
    });

  // Each site's posts: `count` of them, by the site's name
  const postsOf =
    (counts: Record<string, number>) =>
    (site: SectionSite): SectionPost[] =>
      Array.from({ length: counts[site.id] ?? 0 }, (_, index) => ({
        gamerClass: 'test-gamer',
        logo: null,
        author: `${site.name} ${index + 1}`,
        info: null,
        children: <div class="body">{`${site.name} ${index + 1}`}</div>
      }));

  const Section = ({ counts }: { counts: Record<string, number> }) => {
    const siteLinks = useSiteLinks<SectionSite, GuideLink, number>({
      sites,
      initialLinks: { 'xbox-achievements': [], 'playstation-trophies': [], 'gamertag-nation': [], psnprofiles: [] },
      feature: 'test',
      read: () => Promise.resolve(null),
      importFrom: () => Promise.resolve(),
      toChanges: () => ({}),
      logArea: 'test',
      noun: 'posts',
      newLink: (url) => ({ url, guides: null, importing: false }),
      link: () => null,
      unlink: () => undefined,
      forget: () => undefined
    });

    return (
      <SiteSection
        class="test-section"
        sites={sites}
        siteLinks={siteLinks}
        linksList={(site) => ({
          site: site.name,
          status: () => null,
          askInformation: `Link ${site.name}`,
          askLabel: `${site.name} Url`
        })}
        postsFor={postsOf(counts)}
        noun="review"
        placeList={() => ({ list: find('main ul.posts') })}
      />
    );
  };

  const open = async (props: Parameters<typeof Section>[0]) => {
    setHtml('@ta-x-test-views/game-reviews/gta-vi-official-and-user-review.html');
    let root: ReturnType<typeof mountForTest> | undefined;
    await act(() => {
      root = mountForTest(<Section {...props} />, document.body.appendChild(document.createElement('div')));
    });
    return root;
  };

  const selectedTab = (): string | null =>
    document.querySelector('.test-section [role="tab"][aria-selected="true"]')?.textContent ?? null;
  const authors = (): string[] =>
    [...document.querySelectorAll('main ul.posts > li .test-gamer > a')].map((author) => author.textContent);

  describe('its tabs (useSiteTabs)', () => {
    test('should select the first site turned on, and keep the one selected as others are turned on', async () => {
      turnOn({ playstation: true, gamertag: true });
      await open({ counts: {} });
      expect(selectedTab()).toBe('Playstation Trophies');

      click(findByText('.test-section [role="tab"]', 'Gamertag Nation'));
      await act(() => turnOn({ xbox: true }));

      expect(selectedTab()).toBe('Gamertag Nation');
    });

    test('should select the first site left when the one selected is turned off, and draw nothing once none is on', async () => {
      turnOn({ xbox: true, gamertag: true });
      await open({ counts: {} });
      click(findByText('.test-section [role="tab"]', 'Gamertag Nation'));

      await act(() => turnOn({ gamertag: false }));
      expect(selectedTab()).toBe('Xbox Achievements');

      await act(() => turnOn({ xbox: false }));
      expect(document.querySelector('.test-section')).toBeNull();
    });
  });

  describe('its posts', () => {
    test("should show every site's post turned on, in the sites' order", async () => {
      turnOn({ xbox: true, playstation: true, gamertag: true });

      await open({ counts: { 'xbox-achievements': 1, 'gamertag-nation': 2 } });

      expect(authors()).toEqual(['XboxAchievements 1', 'Gamertag Nation 1']);
    });

    test('should stay on the page number shown as the posts change, clamped to those there are', async () => {
      turnOn({ gamertag: true });
      const root = await open({ counts: { 'gamertag-nation': 3 } });
      click(findByText('main ul.pagination a', '3'));
      expect(authors()).toEqual(['Gamertag Nation 3']);

      await act(() => root?.render(<Section counts={{ 'gamertag-nation': 4 }} />));
      expect(authors()).toEqual(['Gamertag Nation 3']);

      await act(() => root?.render(<Section counts={{ 'gamertag-nation': 2 }} />));
      expect(authors()).toEqual(['Gamertag Nation 2']);

      // The page paged to stays: it's there again with the posts
      await act(() => root?.render(<Section counts={{ 'gamertag-nation': 3 }} />));
      expect(authors()).toEqual(['Gamertag Nation 3']);
    });
  });
});
