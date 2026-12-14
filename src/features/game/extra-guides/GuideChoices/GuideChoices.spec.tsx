import { click, find, mountInPage } from '@ta-x-test';
import { useState } from 'preact/hooks';

import type { GuideAchievement, GuideMatch } from '../guide-matching';
import type { ImportedGuide } from '../imported-guide';

import { GuideChoices } from './GuideChoices';

describe('game/extra-guides/GuideChoices', () => {
  const url = 'https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/guide/';
  const achievement: GuideAchievement = { id: '392907', title: 'Persian Victory', description: 'Win as the Persians' };
  const guide = (text: string, description?: string): ImportedGuide => ({
    title: 'Persian Victory',
    href: '',
    guide: text,
    ...(description === undefined ? {} : { description })
  });
  const unsettled: GuideMatch = {
    kind: 'unsettled',
    candidates: [
      {
        guide: guide('<p>Simply win a game whilst playing as the Persians.</p>', 'Win a game playing as the Persians.'),
        occurrence: 0
      },
      { guide: guide(''), occurrence: 1 }
    ]
  };

  const render = (match: GuideMatch, onPick = vi.fn(), onUnpick = vi.fn()): Element | null =>
    mountInPage(
      <GuideChoices
        site="XboxAchievements"
        achievement={achievement}
        matches={[{ url, match }]}
        onPick={onPick}
        onUnpick={onUnpick}
      />
    ).container.firstElementChild;

  test("should list a page's guides sharing the title, each with its description and its text's start, and pick the one chosen", () => {
    const onPick = vi.fn();
    const choices = render(unsettled, onPick);

    expect(find('p', choices).textContent.trim()).toBe(
      "XboxAchievements has 2 guides titled Persian Victory, and I couldn't tell which is this achievement's. Choose it, and the others go to the achievements sharing its title:"
    );
    expect(
      [...(choices?.querySelectorAll('li') ?? [])].map((item) => [...item.children].map((child) => child.textContent))
    ).toEqual([
      ['Win a game playing as the Persians.', 'Simply win a game whilst playing as the Persians.', 'This one'],
      ['No description', 'No guide', 'This one']
    ]);

    click(find('li:last-child a[role="button"]', choices));

    expect(onPick).toHaveBeenCalledExactlyOnceWith(url, 1);
  });

  // Each button is heard on its own, away from the guide above it
  test('should name each button by its guide to a screen reader, starting with the words it shows', () => {
    const choices = render(unsettled);

    expect(
      [...(choices?.querySelectorAll('li a[role="button"]') ?? [])].map((button) => button.getAttribute('aria-label'))
    ).toEqual(['This one, guide 1 of 2: Win a game playing as the Persians.', 'This one, guide 2 of 2']);
  });

  // It may be another achievement's: linking it is the user's say
  test("should offer to link a page's only guide with the title, saying it may be another's", () => {
    const onPick = vi.fn();
    const choices = render(
      { kind: 'unsettled', candidates: [{ guide: guide('<p>Win as the Persians.</p>'), occurrence: 0 }] },
      onPick
    );

    expect(find('p', choices).textContent.trim()).toBe(
      "XboxAchievements has 1 guide titled Persian Victory, and I couldn't tell if it's for this achievement or another with the same title. If it's this one's, link it:"
    );
    const button = find('li a[role="button"]', choices);
    expect(button.textContent.trim()).toBe('Link this guide');

    click(button);

    expect(onPick).toHaveBeenCalledExactlyOnceWith(url, 0);
  });

  test("should cut a long guide's text short", () => {
    const long = 'word '.repeat(60);
    const choices = render({ kind: 'unsettled', candidates: [{ guide: guide(`<p>${long}</p>`), occurrence: 0 }] });

    expect(find('li p:nth-child(2)', choices).textContent).toBe(`${long.slice(0, 140).trimEnd()}…`);
  });

  test.each([
    { text: '<div class="lazyYT" data-youtube-id="0okQ-Sfiugk"></div>', shown: 'Video only' },
    { text: '<p><img src="https://www.xboxachievements.com/persians.png"></p>', shown: 'Pictures only' },
    { text: '<div><div></div></div>', shown: 'No guide' }
  ])('should say what a guide with no text has instead: $shown', ({ text, shown }) => {
    const choices = render({ kind: 'unsettled', candidates: [{ guide: guide(text), occurrence: 0 }] });

    expect(find('li p:nth-child(2) em', choices).textContent).toBe(shown);
  });

  test('should offer to choose again where the user picked, taking the pick back', () => {
    const onUnpick = vi.fn();
    const choices = render({ kind: 'found', guide: guide('<p>Win.</p>'), picked: true }, vi.fn(), onUnpick);

    expect(choices?.textContent).toBe(
      "You chose this achievement's XboxAchievements guide titled Persian Victory. Choose again"
    );
    click(find('a[role="button"]', choices));

    expect(onUnpick).toHaveBeenCalledExactlyOnceWith(url);
  });

  test("should keep the focus on the page's choice when a pick or taking it back takes the pressed button away", () => {
    const picked: GuideMatch = { kind: 'found', guide: guide('<p>Win.</p>'), picked: true };
    const Choosing = () => {
      const [match, setMatch] = useState<GuideMatch>(unsettled);
      return (
        <GuideChoices
          site="XboxAchievements"
          achievement={achievement}
          matches={[{ url, match }]}
          onPick={() => setMatch(picked)}
          onUnpick={() => setMatch(unsettled)}
        />
      );
    };
    const { container } = mountInPage(<Choosing />);

    click(find('li:last-child a[role="button"]', container));

    expect(document.activeElement).toBe(find('a[role="button"]', container));

    click(find('a[role="button"]', container));

    expect(document.activeElement).toBe(find('li:first-child a[role="button"]', container));
  });

  test.each<GuideMatch>([{ kind: 'none' }, { kind: 'found', guide: guide('<p>Win.</p>'), picked: false }])(
    'should show nothing where the page settled it: %o',
    (match) => {
      expect(render(match)).toBeNull();
    }
  );
});
