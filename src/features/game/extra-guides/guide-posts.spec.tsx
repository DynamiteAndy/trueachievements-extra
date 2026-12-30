import sheet from '@ta-x-scss/index.scss';
import { find, mountForTest, readFixtureDocument, renderElement, required, setHtml } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { GamertagNationIcon, SitePost, SitePosts, useShownPosts } from '../shared';

import { guideSolutionPost, shownGuidePost, solutionsList, type GuidePostProps } from './guide-posts';
import { guideSites, type GuideSite } from './guide-sites';
import styles from './styles';

import type { ShownGuide } from './guide-site-links';

describe('game/extra-guides/guide-posts', () => {
  // A guide as the section shows it: its post laid out as one of the site's solutions
  const GuidePost = (props: GuidePostProps) => <SitePost {...guideSolutionPost(props)} />;

  test("renders the guide like the site's own solutions: the site in the gamer column, then the guide", () => {
    // Gamertag Nation's guide for Did everybody see that? (LEGO Pirates of the Caribbean)
    const solution = renderElement(
      <GuidePost
        name="Gamertag Nation"
        icon={<GamertagNationIcon class="ta-x-gamertagnation-icon" />}
        href="https://www.gamertagnation.com/achievements.php?a=38193"
        info="This guide was imported from GamertagNation.com"
        guide='Follow Davy Jones to the highest mast, then press <img src="/images/controllerbuttons/Xbox%20One/cn_A.png" alt="A Button" width="18" height="18"> twice.'
      />
    );

    expect(solution.tagName).toBe('LI');
    const gamer = find('.gamer', solution);
    expect(gamer.className).toBe('gamer ta-x-achievement-guide');
    expect([...gamer.children].map((child) => child.tagName.toLowerCase())).toEqual(['svg', 'a', 'div']);
    expect(find('svg', gamer).getAttribute('class')).toBe('ta-x-gamertagnation-icon');
    const link = find('a', gamer);
    expect([
      link.getAttribute('href'),
      link.getAttribute('target'),
      link.getAttribute('rel'),
      link.textContent
    ]).toEqual([
      'https://www.gamertagnation.com/achievements.php?a=38193',
      '_blank',
      'nofollow noopener noreferrer',
      'Gamertag Nation'
    ]);
    expect(find('.info', gamer).textContent).toBe('This guide was imported from GamertagNation.com');
    expect(find('article > .body', solution).innerHTML).toBe(
      'Follow Davy Jones to the highest mast, then press <img src="/images/controllerbuttons/Xbox%20One/cn_A.png" alt="A Button" width="18" height="18" loading="lazy" decoding="async"> twice.'
    );
  });

  test("shows its author, linking to their profile, and its votes and comments as the site's own buttons", () => {
    // Gamertag Nation's guide for Inconceivable! (Gears of War), by B8TINGU, and XboxAchievements', by marx0r
    const guide = 'https://www.gamertagnation.com/achievements.php?a=2180';
    const voted = renderElement(
      <GuidePost
        name="Gamertag Nation"
        icon={null}
        href={guide}
        info="This guide was imported from GamertagNation.com"
        guide="Using the two controller method."
        author="B8TINGU"
        authorHref="https://www.gamertagnation.com/member/b8tingu"
        votes={{ up: 9, down: 0 }}
      />
    );
    const xboxGuide = 'https://www.xboxachievements.com/game/gears-of-war/achievement/6759-inconceivable-.html';
    const commented = renderElement(
      <GuidePost
        name="XboxAchievements"
        icon={null}
        href={xboxGuide}
        info="This guide was imported from XboxAchievements.com"
        guide="All Annex games have a point limit."
        author="marx0r"
        comments={14}
      />
    );
    const gamer = (solution: Element) => find('.gamer > a', solution);
    const buttons = (solution: Element) =>
      [...solution.querySelectorAll('article > .info > a')].map((button) => [
        button.className,
        button.textContent.trim(),
        button.getAttribute('href')
      ]);

    expect([gamer(voted).textContent, gamer(voted).getAttribute('href')]).toEqual([
      'B8TINGU',
      'https://www.gamertagnation.com/member/b8tingu'
    ]);
    // Gamertag Nation's guides have no comments: 0, as a site solution with none shows
    expect(buttons(voted)).toEqual([
      ['pos', '9', guide],
      ['neg', '0', guide],
      ['cmt', '0', guide]
    ]);
    // No profile link for the page's author: their name links to the guide
    expect([gamer(commented).textContent, gamer(commented).getAttribute('href')]).toEqual(['marx0r', xboxGuide]);
    expect(buttons(commented)).toEqual([['cmt', '14', xboxGuide]]);
  });

  // A byline with no name in it, as well as a page without one (above)
  test("shows the site's name, linking to the guide, where its author's name is blank", () => {
    const href = 'https://www.gamertagnation.com/achievements.php?a=2180';
    const solution = renderElement(
      <GuidePost
        name="Gamertag Nation"
        icon={null}
        href={href}
        info="This guide was imported from GamertagNation.com"
        guide="Using the two controller method."
        author=""
      />
    );
    const shown = find('.gamer > a', solution);

    expect([shown.textContent, shown.getAttribute('href')]).toEqual(['Gamertag Nation', href]);
  });

  describe('a guide by several authors', () => {
    // As PSNProfiles' guide for Rayman Legends Retold is
    const post = (coAuthors: NonNullable<GuidePostProps['coAuthors']>) => {
      const url = 'https://psnprofiles.com/guide/26497-rayman-legends-retold-trophy-guide';
      const guide = {
        title: 'Dynamite',
        href: `${url}#6-dynamite`,
        guide: 'Complete Dynamite.',
        author: 'Roronora_Zoro666',
        authorHref: 'https://psnprofiles.com/Roronora_Zoro666',
        coAuthors
      };
      const psnProfiles = required(guideSites.find((site) => site.guide.name === 'PSNProfiles'));

      return renderElement(<SitePost {...shownGuidePost(psnProfiles, { url, guide })} />);
    };

    test('names each, commas between them, linking to their profile in a tab of its own', () => {
      const authors = required(
        post([
          { name: 'Lil-Gameboy123', href: 'https://psnprofiles.com/Lil-Gameboy123' },
          // As a store changed by hand could have it
          { name: 'ShrubbaTub', href: 'javascript:alert(1)' }
        ]).querySelector('.gamer > .ta-x-post-authors')
      );

      expect(authors.textContent).toBe('Roronora_Zoro666, Lil-Gameboy123, ShrubbaTub');
      expect(
        [...authors.children].map((name) => [
          name.textContent,
          ...['href', 'target', 'rel'].map((key) => name.getAttribute(key))
        ])
      ).toEqual([
        ['Roronora_Zoro666', 'https://psnprofiles.com/Roronora_Zoro666', '_blank', 'nofollow noopener noreferrer'],
        ['Lil-Gameboy123', 'https://psnprofiles.com/Lil-Gameboy123', '_blank', 'nofollow noopener noreferrer'],
        ['ShrubbaTub', null, '_blank', 'nofollow noopener noreferrer']
      ]);
    });

    // Between the two breakpoints (767.5px, on a scaled display) the column is still the site's row, where the text
    // beside the logo would squeeze it
    test("keeps each name whole, and the logo's size, on any screen", () => {
      const css = sheet.replace(/\s+/g, '');
      const column = 'body.trueachievement-extras.ta-x-achievement-guide.gamer';

      expect(css).toContain(`${column}.ta-x-post-authorsa{white-space:nowrap}`);
      expect(css).toContain(`${column}>svg{flex:none}`);
    });
  });

  test('leaves out a stored link to the guide that is no web address', () => {
    // A guide stored by an older version, whose link wasn't checked when it was read
    const solution = renderElement(
      <GuidePost
        name="Gamertag Nation"
        icon={null}
        href="javascript:alert(1)"
        info="This guide was imported from GamertagNation.com"
        guide="Follow Davy Jones to the highest mast."
      />
    );

    const link = find('.gamer a', solution);
    expect([link.hasAttribute('href'), link.textContent]).toEqual([false, 'Gamertag Nation']);
  });

  test("shows the guide's videos like the site's own, where the cleaner left their placeholders", async () => {
    const list = document.body.appendChild(document.createElement('ul'));
    await act(() => {
      mountForTest(
        <GuidePost
          name="PlaystationTrophies"
          icon={null}
          href="https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/trophy/1-down-in-smoke.html"
          info="This guide was imported from PlaystationTrophies.org"
          guide='<p>Watch this:</p><p><div class="lazyYT" data-youtube-id="o0Qif-aGLIM"></div></p><p>Done.</p>'
        />,
        list
      );
    });

    const body = find('article > .body', list);
    expect(body.querySelectorAll('.lazyYT')).toHaveLength(1);
    const video = find('.lazyYT', body);
    expect(video.className).toBe('lazyYT lazyYT-container');
    // The video itself (its thumbnail and player) is YouTubeVideo's: its spec checks them
    expect(video.getAttribute('data-youtube-id')).toBe('o0Qif-aGLIM');
    expect(body.textContent).toBe('Watch this:Done.');
  });

  test.each([
    {
      // Close Shave (Metal Gear Solid HD Edition), as stored before its buttons were TrueAchievements': the site's own
      // address, which TrueAchievements doesn't have
      site: 'XboxAchievements',
      href: 'https://www.xboxachievements.com/game/metal-gear-solid-hd-collection/achievement/61613-close-shave.html',
      button: '<img src="/images/misc/y.png" title="Y But">',
      expected:
        '<img src="/images/controllerbuttons/Xbox%20One/cn_Y.png" alt="cn_Y" width="18" height="18" loading="lazy" decoding="async">'
    },
    {
      // The same achievement's trophy: the site's pictures don't load on other sites
      site: 'PlaystationTrophies',
      href: 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/trophy/38485-close-shave.html',
      button: '<img src="https://www.playstationtrophies.org/forum/images/smilies/circle18x18.png">',
      expected:
        '<img src="/images/controllerbuttons/Xbox%20One/cn_B.png" alt="cn_B" width="18" height="18" loading="lazy" decoding="async">'
    }
  ])("uses TrueAchievements' buttons in a guide $site stored with its own", ({ site, href, button, expected }) => {
    const solution = renderElement(
      <GuidePost name={site} icon={null} href={href} info="" guide={`Press ${button}.`} />
    );

    expect(find('article > .body', solution).innerHTML).toBe(`Press ${expected}.`);
  });

  test('cleans a guide stored by an older version, which kept script links and embeds', () => {
    const solution = renderElement(
      <GuidePost
        name="XboxAchievements"
        icon={null}
        href="https://www.xboxachievements.com/game/mass-effect/achievement/11304-medal-of-honor.html"
        info="This guide was imported from XboxAchievements.com"
        guide='<p style="text-align:justify">Finish the <a href="javascript:alert(1)">main quest</a>.</p><object data="https://example.com/x.swf"></object>'
      />
    );

    expect(find('article > .body', solution).innerHTML).toBe(
      '<p style="text-align:justify">Finish the <a>main quest</a>.</p>'
    );
  });

  describe("in the achievement's solutions", () => {
    // The section's posts for an achievement (SiteSection draws them through these): each site's guide at the top of
    // the achievement's solutions, the site's heading and list added where it has none
    const GuideSolutions = ({ solutions }: { solutions: { site: GuideSite; guides: ShownGuide[] }[] }) => (
      <SitePosts
        sites={solutions.map(({ site, guides }) => ({
          id: site.id,
          label: site.label,
          posts: guides.map((guide) => shownGuidePost(site, guide))
        }))}
        noun="guide"
        placeList={() => solutionsList(solutions[0]?.guides[0]?.guide.title ?? '')}
        shownPosts={useShownPosts()}
      />
    );

    const solution = {
      site: guideSites[0],
      guide: {
        url: 'https://www.xboxachievements.com/game/g-force/guide/',
        guide: {
          title: 'Combat Veteran',
          href: 'https://www.xboxachievements.com/game/g-force/guide/#combat',
          guide: '<p>A guide</p>'
        }
      }
    };

    // Each site with its one guide for the achievement
    const toSolutions = (...shown: { site: GuideSite; guide: ShownGuide }[]) =>
      shown.map(({ site, guide }) => ({ site, guides: [guide] }));

    // The site's own heading on an achievement page that has solutions
    const siteHeading = (): Element => {
      return find('#oSolutions', readFixtureDocument('@ta-x-test-views/achievement-page/with-solutions.html'));
    };

    test("adds the site's solutions heading and list where the site puts them (after #divDynLb) when it has none", async () => {
      setHtml('@ta-x-test-views/achievement-page/savior-of-asgard.html');

      await act(() => {
        mountForTest(<GuideSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
      });

      const heading = find('#oSolutions');
      expect(find('#divDynLb').nextElementSibling).toBe(heading);
      expect(heading.tagName).toBe(siteHeading().tagName);
      // The site's classes, and ours so capture mode keeps the site's rules for it
      expect(heading.className).toBe(`${siteHeading().className} ${styles.solutionsHeading}`);
      expect(heading.textContent.trim()).toBe('How to unlock the Combat Veteran achievement');
      expect(required(heading.nextElementSibling).matches(`ul.posts.${styles.solutionsList}`)).toBe(true);
      expect(required(required(heading.nextElementSibling).nextElementSibling).matches('.add-comment')).toBe(true);
    });

    test("shows each guide's author and its votes and comments, as read from the guide page", async () => {
      setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
      const gamertagNation = { ...solution, site: guideSites[2] };
      const read = {
        author: 'B8TINGU',
        authorHref: 'https://www.gamertagnation.com/member/b8tingu',
        votes: { up: 9, down: 0 }
      };

      await act(() => {
        mountForTest(
          <GuideSolutions
            solutions={toSolutions(
              {
                ...solution,
                guide: { ...solution.guide, guide: { ...solution.guide.guide, author: 'marx0r', comments: 14 } }
              },
              {
                ...gamertagNation,
                guide: { ...gamertagNation.guide, guide: { ...gamertagNation.guide.guide, ...read } }
              }
            )}
          />,
          document.createElement('div')
        );
      });

      expect(
        [...document.querySelectorAll('ul.posts > li')]
          .slice(0, 2)
          .map((post) => [
            find('.gamer > a', post).textContent,
            [...post.querySelectorAll('article > .info > a')].map(
              (button) => `${button.className} ${button.textContent.trim()}`
            )
          ])
      ).toEqual([
        ['marx0r', ['cmt 14']],
        ['B8TINGU', ['pos 9', 'neg 0', 'cmt 0']]
      ]);
    });

    test('uses the list the achievement already has, adding no heading', async () => {
      setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
      const list = find('ul.posts');
      const siteSolutions = list.children.length;

      await act(() => {
        mountForTest(<GuideSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
      });

      expect(document.querySelectorAll('#oSolutions')).toHaveLength(1);
      expect(list.children).toHaveLength(siteSolutions + 1);
    });

    test('removes the heading and list it added once the last guide goes', async () => {
      setHtml('@ta-x-test-views/achievement-page/savior-of-asgard.html');
      const container = document.createElement('div');
      const root = mountForTest(<GuideSolutions solutions={toSolutions(solution)} />, container);
      await act(() => {});
      expect(document.querySelector('#oSolutions')).not.toBeNull();

      await act(() => root.render(<GuideSolutions solutions={toSolutions()} />));

      expect(document.querySelector('#oSolutions')).toBeNull();
      expect(document.querySelector('ul.posts')).toBeNull();

      await act(() => root.render(<GuideSolutions solutions={toSolutions(solution)} />));

      expect(document.querySelectorAll('#oSolutions')).toHaveLength(1);
      expect(find('ul.posts').querySelectorAll(':scope > li')).toHaveLength(1);
    });

    test('removes the heading and list it added when it unmounts', async () => {
      setHtml('@ta-x-test-views/achievement-page/savior-of-asgard.html');
      const root = mountForTest(<GuideSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
      await act(() => {});

      await act(() => root.unmount());

      expect(document.querySelector('#oSolutions')).toBeNull();
      expect(document.querySelector('ul.posts')).toBeNull();
    });

    test("takes its guides out of the site's list and leaves the site's solutions and heading", async () => {
      setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
      const list = find('ul.posts');
      const siteSolutions = list.children.length;
      const root = mountForTest(<GuideSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
      await act(() => {});

      await act(() => root.render(<GuideSolutions solutions={toSolutions()} />));

      expect(document.querySelectorAll('#oSolutions')).toHaveLength(1);
      expect(list.isConnected).toBe(true);
      expect(list.children).toHaveLength(siteSolutions);
    });
  });
});
