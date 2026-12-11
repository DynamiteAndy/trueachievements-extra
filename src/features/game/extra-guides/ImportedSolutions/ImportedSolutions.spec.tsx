import { find, mountForTest, readFixtureDocument, required, setHtml } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { guideSites, type GuideSite } from '../guide-sites';

import type { ShownGuide } from '../guide-site-links';

import { ImportedSolutions } from './ImportedSolutions';

describe('game/extra-guides/ImportedSolutions', () => {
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
    setHtml('@ta-x-test-views/achievement-page/no-solutions.html');

    await act(() => {
      mountForTest(<ImportedSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
    });

    const heading = find('#oSolutions');
    expect(find('#divDynLb').nextElementSibling).toBe(heading);
    expect(heading.textContent.trim()).toBe('How to unlock the Combat Veteran achievement');
    expect(required(heading.nextElementSibling).matches('ul.posts')).toBe(true);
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
        <ImportedSolutions
          solutions={toSolutions(
            {
              ...solution,
              guide: { ...solution.guide, guide: { ...solution.guide.guide, author: 'marx0r', comments: 14 } }
            },
            { ...gamertagNation, guide: { ...gamertagNation.guide, guide: { ...gamertagNation.guide.guide, ...read } } }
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

  test('adds them after the video player on an older page without #divDynLb', async () => {
    setHtml('@ta-x-test-views/achievement-page/old-video-player.html');
    expect(document.querySelector('ul.posts')).toBeNull();

    await act(() => {
      mountForTest(<ImportedSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
    });

    const heading = find('#oSolutions');
    const player = find('main .nn_player_w');
    expect(player.nextElementSibling).toBe(heading);
    expect(heading.tagName).toBe(siteHeading().tagName);
    expect(heading.className).toBe(siteHeading().className);
    expect(heading.textContent.trim()).toBe(siteHeading().textContent.trim());
    expect(required(heading.nextElementSibling).matches('ul.posts')).toBe(true);
    expect(required(heading.nextElementSibling).querySelectorAll(':scope > li')).toHaveLength(1);
  });

  test("keeps a site's pagination on its guide while the same guides come again, and goes back to the first when they change", async () => {
    setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
    // A new list each time, as the links and picks give one on every change
    const guides = (...titles: string[]): ShownGuide[] =>
      titles.map((title) => ({
        url: solution.guide.url,
        guide: { title: 'Combat Veteran', href: `${solution.guide.url}#${title}`, guide: `<p>${title}</p>` }
      }));
    const current = (): string => find('ul.pagination [aria-current="true"]').getAttribute('aria-label') ?? '';
    const root = mountForTest(
      <ImportedSolutions solutions={[{ site: solution.site, guides: guides('first', 'second') }]} />,
      document.createElement('div')
    );
    await act(() => {});

    await act(() => find<HTMLElement>('ul.pagination [aria-label="Guide 2 of 2"]').click());
    expect(current()).toBe('Guide 2 of 2');

    await act(() =>
      root.render(<ImportedSolutions solutions={[{ site: solution.site, guides: guides('first', 'second') }]} />)
    );
    expect(current()).toBe('Guide 2 of 2');

    await act(() =>
      root.render(<ImportedSolutions solutions={[{ site: solution.site, guides: guides('first', 'third') }]} />)
    );
    expect(current()).toBe('Guide 1 of 2');
  });

  test('uses the list the achievement already has, adding no heading', async () => {
    setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
    const list = find('ul.posts');
    const siteSolutions = list.children.length;

    await act(() => {
      mountForTest(<ImportedSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
    });

    expect(document.querySelectorAll('#oSolutions')).toHaveLength(1);
    expect(list.children).toHaveLength(siteSolutions + 1);
  });

  test('removes the heading and list it added once the last guide goes', async () => {
    setHtml('@ta-x-test-views/achievement-page/no-solutions.html');
    const container = document.createElement('div');
    const root = mountForTest(<ImportedSolutions solutions={toSolutions(solution)} />, container);
    await act(() => {});
    expect(document.querySelector('#oSolutions')).not.toBeNull();

    await act(() => root.render(<ImportedSolutions solutions={toSolutions()} />));

    expect(document.querySelector('#oSolutions')).toBeNull();
    expect(document.querySelector('ul.posts')).toBeNull();

    await act(() => root.render(<ImportedSolutions solutions={toSolutions(solution)} />));

    expect(document.querySelectorAll('#oSolutions')).toHaveLength(1);
    expect(find('ul.posts').querySelectorAll(':scope > li')).toHaveLength(1);
  });

  test('removes the heading and list it added when it unmounts', async () => {
    setHtml('@ta-x-test-views/achievement-page/no-solutions.html');
    const root = mountForTest(<ImportedSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
    await act(() => {});

    await act(() => root.unmount());

    expect(document.querySelector('#oSolutions')).toBeNull();
    expect(document.querySelector('ul.posts')).toBeNull();
  });

  test("takes its guides out of the site's list and leaves the site's solutions and heading", async () => {
    setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
    const list = find('ul.posts');
    const siteSolutions = list.children.length;
    const root = mountForTest(<ImportedSolutions solutions={toSolutions(solution)} />, document.createElement('div'));
    await act(() => {});

    await act(() => root.render(<ImportedSolutions solutions={toSolutions()} />));

    expect(document.querySelectorAll('#oSolutions')).toHaveLength(1);
    expect(list.isConnected).toBe(true);
    expect(list.children).toHaveLength(siteSolutions);
  });
});
